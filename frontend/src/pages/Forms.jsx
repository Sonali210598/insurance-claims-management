import { useEffect, useState } from "react";
import API from "../services/api";
import "./Management.css";
import "./Forms.css";

const FIELD_TYPES = [
  "text",
  "number",
  "date",
  "dropdown",
  "checkbox",
  "radio",
  "file",
  "textarea",
];

const OPERATORS = [
  { value: "equals", label: "Equals" },
  { value: "notEquals", label: "Not Equals" },
  { value: "greaterThan", label: "Greater Than" },
  { value: "lessThan", label: "Less Than" },
  { value: "contains", label: "Contains" },
  { value: "isEmpty", label: "Is Empty" },
  { value: "isNotEmpty", label: "Is Not Empty" },
];

const emptyForm = {
  name: "",
  productId: "",
  fields: [],
  settings: "{}",
};

const createField = (type = "text") => ({
  id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  name: "",
  label: "",
  type,
  required: false,
  placeholder: "",
  options: ["Option 1", "Option 2"],
  conditions: [],
  requiredWhen: [],
});

const needsConditionValue = (operator) =>
  !["isEmpty", "isNotEmpty"].includes(operator);

// Conditional logic evaluator for frontend preview.
const evaluateCondition = (condition, values) => {
  const actualValue = values[condition.field];
  const expectedValue = condition.value;

  switch (condition.operator) {
    case "equals":
      return String(actualValue ?? "") === String(expectedValue ?? "");

    case "notEquals":
      return String(actualValue ?? "") !== String(expectedValue ?? "");

    case "greaterThan":
      return Number(actualValue) > Number(expectedValue);

    case "lessThan":
      return Number(actualValue) < Number(expectedValue);

    case "contains":
      return Array.isArray(actualValue)
        ? actualValue.includes(expectedValue)
        : String(actualValue ?? "").includes(String(expectedValue ?? ""));

    case "isEmpty":
      return (
        actualValue === undefined ||
        actualValue === null ||
        actualValue === "" ||
        (Array.isArray(actualValue) && actualValue.length === 0)
      );

    case "isNotEmpty":
      return !(
        actualValue === undefined ||
        actualValue === null ||
        actualValue === "" ||
        (Array.isArray(actualValue) && actualValue.length === 0)
      );

    default:
      return false;
  }
};

const evaluateConditions = (conditions, values) => {
  if (!Array.isArray(conditions) || conditions.length === 0) return true;

  // All conditions must match (AND logic).
  return conditions.every((condition) =>
    evaluateCondition(condition, values)
  );
};

export default function Forms() {
  const [forms, setForms] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [settings, setSettings] = useState("{}");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragIndex, setDragIndex] = useState(null);
  const [previewValues, setPreviewValues] = useState({});

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [formRes, productRes] = await Promise.all([
        API.get("/forms"),
        API.get("/products"),
      ]);

      const formData = formRes.data;
      const productData = productRes.data;

      setForms(
        Array.isArray(formData)
          ? formData
          : formData?.forms || formData?.data?.forms || []
      );

      setProducts(
        Array.isArray(productData)
          ? productData
          : productData?.products || productData?.data?.products || []
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load forms");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, fields: [] });
    setSettings("{}");
    setPreviewValues({});
    setShowPreview(false);
    setError("");
    setShowModal(true);
  };

  const openEdit = async (item) => {
    try {
      setError("");

      const response = await API.get(`/forms/${item._id}`);
      const data =
        response.data.data || response.data.form || response.data;

      setEditingId(item._id);

      setForm({
        name: data.name || "",
        productId: data.productId?._id || data.productId || "",
        fields: (data.fields || []).map((field, index) => ({
          ...field,
          id: field.id || `existing_${index}_${Date.now()}`,
          options: Array.isArray(field.options) ? field.options : [],
          conditions: Array.isArray(field.conditions)
            ? field.conditions
            : [],
          requiredWhen: Array.isArray(field.requiredWhen)
            ? field.requiredWhen
            : [],
        })),
      });

      setSettings(JSON.stringify(data.settings || {}, null, 2));
      setPreviewValues({});
      setShowPreview(false);
      setShowModal(true);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load form details");
    }
  };

  const updateField = (index, key, value) => {
    setForm((prev) => ({
      ...prev,
      fields: prev.fields.map((field, i) =>
        i === index ? { ...field, [key]: value } : field
      ),
    }));
  };

  const addField = (type) => {
    setForm((prev) => ({
      ...prev,
      fields: [...prev.fields, createField(type)],
    }));
  };

  const removeField = (index) => {
    setForm((prev) => ({
      ...prev,
      fields: prev.fields.filter((_, i) => i !== index),
    }));
  };

  const moveField = (from, to) => {
    if (from === null || to === null || from === to) return;

    setForm((prev) => {
      const fields = [...prev.fields];
      const [moved] = fields.splice(from, 1);
      fields.splice(to, 0, moved);

      return { ...prev, fields };
    });

    setDragIndex(null);
  };

  const handleOptions = (index, value) => {
    const options = value
      .split(",")
      .map((option) => option.trim())
      .filter(Boolean);

    updateField(index, "options", options);
  };

  // Add or update a condition.
  const updateCondition = (
    fieldIndex,
    conditionType,
    conditionIndex,
    property,
    value
  ) => {
    setForm((prev) => ({
      ...prev,
      fields: prev.fields.map((field, index) => {
        if (index !== fieldIndex) return field;

        const conditions = [...(field[conditionType] || [])];

        conditions[conditionIndex] = {
          ...conditions[conditionIndex],
          [property]: value,
        };

        return { ...field, [conditionType]: conditions };
      }),
    }));
  };

  const addCondition = (fieldIndex, conditionType) => {
    const currentField = form.fields[fieldIndex];

    const availableFields = form.fields.filter(
      (field, index) =>
        index !== fieldIndex && field.name.trim()
    );

    if (!availableFields.length) {
      setError("Add another field with a Field Name before adding a condition.");
      return;
    }

    setError("");

    const firstField = availableFields[0];

    const newCondition = {
      field: firstField.name,
      operator: "equals",
      value: "",
    };

    setForm((prev) => ({
      ...prev,
      fields: prev.fields.map((field, index) =>
        index === fieldIndex
          ? {
              ...field,
              [conditionType]: [
                ...(field[conditionType] || []),
                newCondition,
              ],
            }
          : field
      ),
    }));
  };

  const removeCondition = (fieldIndex, conditionType, conditionIndex) => {
    setForm((prev) => ({
      ...prev,
      fields: prev.fields.map((field, index) =>
        index === fieldIndex
          ? {
              ...field,
              [conditionType]: (field[conditionType] || []).filter(
                (_, i) => i !== conditionIndex
              ),
            }
          : field
      ),
    }));
  };

  const renderConditionEditor = (field, index, conditionType, title) => {
    const conditions = field[conditionType] || [];

    const availableFields = form.fields.filter(
      (item, fieldIndex) =>
        fieldIndex !== index && item.name.trim()
    );

    return (
      <div className="fb-condition-section">
        <div className="fb-condition-heading">
          <div>
            <strong>{title}</strong>
            <small>
              {conditions.length
                ? "All conditions must match."
                : "No conditions added."}
            </small>
          </div>

          <button
            type="button"
            className="mg-secondary"
            onClick={() => addCondition(index, conditionType)}
            disabled={!availableFields.length}
          >
            + Add Condition
          </button>
        </div>

        {conditions.map((condition, conditionIndex) => {
          const sourceField = availableFields.find(
            (item) => item.name === condition.field
          );

          return (
            <div
              className="fb-condition-row"
              key={`${conditionType}_${conditionIndex}`}
            >
              <select
                value={condition.field}
                onChange={(e) =>
                  updateCondition(
                    index,
                    conditionType,
                    conditionIndex,
                    "field",
                    e.target.value
                  )
                }
              >
                <option value="">Select field</option>
                {availableFields.map((item) => (
                  <option key={item.id} value={item.name}>
                    {item.label || item.name}
                  </option>
                ))}
              </select>

              <select
                value={condition.operator}
                onChange={(e) => {
                  const operator = e.target.value;

                  setForm((prev) => ({
                    ...prev,
                    fields: prev.fields.map((item, i) => {
                      if (i !== index) return item;

                      const updated = [...(item[conditionType] || [])];

                      updated[conditionIndex] = {
                        ...updated[conditionIndex],
                        operator,
                        ...(needsConditionValue(operator)
                          ? {}
                          : { value: undefined }),
                      };

                      return { ...item, [conditionType]: updated };
                    }),
                  }));
                }}
              >
                {OPERATORS.map((operator) => (
                  <option key={operator.value} value={operator.value}>
                    {operator.label}
                  </option>
                ))}
              </select>

              {needsConditionValue(condition.operator) && (
                sourceField &&
                ["dropdown", "radio"].includes(sourceField.type) ? (
                  <select
                    value={condition.value ?? ""}
                    onChange={(e) =>
                      updateCondition(
                        index,
                        conditionType,
                        conditionIndex,
                        "value",
                        e.target.value
                      )
                    }
                  >
                    <option value="">Select value</option>
                    {(sourceField.options || []).map((option, i) => (
                      <option key={i} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    placeholder="Condition value"
                    value={condition.value ?? ""}
                    onChange={(e) =>
                      updateCondition(
                        index,
                        conditionType,
                        conditionIndex,
                        "value",
                        e.target.value
                      )
                    }
                  />
                )
              )}

              <button
                type="button"
                className="fb-remove"
                onClick={() =>
                  removeCondition(index, conditionType, conditionIndex)
                }
              >
                Remove
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  const saveForm = async (e) => {
    e.preventDefault();

    try {
      setError("");

      if (!form.fields.length) {
        setError("Please add at least one form field.");
        return;
      }

      for (const field of form.fields) {
        if (!field.name.trim() || !field.label.trim()) {
          setError("Every field must have a Label and Field Name.");
          return;
        }

        if (
          ["dropdown", "radio"].includes(field.type) &&
          (!field.options || field.options.length === 0)
        ) {
          setError(`${field.label} must have at least one option.`);
          return;
        }

        for (const conditionType of ["conditions", "requiredWhen"]) {
          const conditions = field[conditionType] || [];

          for (const condition of conditions) {
            if (!condition.field || !condition.operator) {
              setError(`${field.label}: complete all condition fields.`);
              return;
            }

            if (
              needsConditionValue(condition.operator) &&
              (condition.value === undefined || condition.value === "")
            ) {
              setError(`${field.label}: enter a condition value.`);
              return;
            }
          }
        }
      }

      const parsedSettings = JSON.parse(settings);

      const payload = {
        name: form.name.trim(),
        productId: form.productId,
        fields: form.fields.map(({ id, ...field }) => {
          const cleanField = { ...field };

          if (Array.isArray(cleanField.conditions)) {
            cleanField.conditions = cleanField.conditions.map(
              ({ field, operator, value }) => ({
                field,
                operator,
                ...(value !== undefined ? { value } : {}),
              })
            );
          }

          if (Array.isArray(cleanField.requiredWhen)) {
            cleanField.requiredWhen = cleanField.requiredWhen.map(
              ({ field, operator, value }) => ({
                field,
                operator,
                ...(value !== undefined ? { value } : {}),
              })
            );
          }

          return cleanField;
        }),
        settings: parsedSettings,
      };

      setLoading(true);

      if (editingId) {
        await API.put(`/forms/${editingId}`, payload);
      } else {
        await API.post("/forms", payload);
      }

      setShowModal(false);
      setForm({ ...emptyForm, fields: [] });
      setEditingId(null);

      await loadData();
    } catch (err) {
      setError(
        err instanceof SyntaxError
          ? "Settings must contain valid JSON."
          : err.response?.data?.message || "Unable to save form"
      );
    } finally {
      setLoading(false);
    }
  };

  const publishForm = async (id) => {
    if (!window.confirm("Publish this form version?")) return;

    try {
      setError("");
      await API.patch(`/forms/${id}/publish`, {});
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to publish form");
    }
  };

  const updatePreviewValue = (fieldName, value) => {
    setPreviewValues((prev) => ({
      ...prev,
      [fieldName]: value,
    }));
  };

  const renderPreviewField = (field, required) => {
    const common = {
      required,
      placeholder: field.placeholder || "",
      name: field.name,
    };

    if (field.type === "textarea") {
      return (
        <textarea
          {...common}
          rows="3"
          value={previewValues[field.name] || ""}
          onChange={(e) =>
            updatePreviewValue(field.name, e.target.value)
          }
        />
      );
    }

    if (field.type === "dropdown") {
      return (
        <select
          {...common}
          value={previewValues[field.name] || ""}
          onChange={(e) =>
            updatePreviewValue(field.name, e.target.value)
          }
        >
          <option value="">Select an option</option>
          {(field.options || []).map((option, i) => (
            <option key={i} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === "radio") {
      return (
        <div className="fb-preview-options">
          {(field.options || []).map((option, i) => (
            <label key={i}>
              <input
                type="radio"
                name={field.name}
                value={option}
                required={required}
                checked={previewValues[field.name] === option}
                onChange={() =>
                  updatePreviewValue(field.name, option)
                }
              />
              {option}
            </label>
          ))}
        </div>
      );
    }

    if (field.type === "checkbox") {
      return (
        <label className="fb-preview-checkbox">
          <input
            type="checkbox"
            checked={Boolean(previewValues[field.name])}
            onChange={(e) =>
              updatePreviewValue(field.name, e.target.checked)
            }
          />
          {field.placeholder || "Yes"}
        </label>
      );
    }

    return (
      <input
        {...common}
        type={
          ["text", "number", "date", "file"].includes(field.type)
            ? field.type
            : "text"
        }
        value={
          field.type === "file"
            ? undefined
            : previewValues[field.name] ?? ""
        }
        onChange={(e) =>
          updatePreviewValue(
            field.name,
            field.type === "file" ? e.target.files?.[0]?.name || "" : e.target.value
          )
        }
      />
    );
  };

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Dynamic Form Builder</h1>
          <p>Create configurable insurance claim forms visually.</p>
        </div>

        <button className="mg-primary" onClick={openCreate}>
          + Create Form
        </button>
      </div>

      {error && <div className="mg-error">{error}</div>}

      <div className="mg-card">
        {loading ? (
          <p className="mg-empty">Loading forms...</p>
        ) : (
          <div className="mg-table-wrap">
            <table className="mg-table">
              <thead>
                <tr>
                  <th>Form Name</th>
                  <th>Product</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Fields</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {forms.map((item) => (
                  <tr key={item._id}>
                    <td><strong>{item.name}</strong></td>
                    <td>
                      {item.productId?.name ||
                        products.find(
                          (p) => p._id === item.productId
                        )?.name ||
                        "—"}
                    </td>
                    <td>v{item.version}</td>
                    <td>
                      <span className={`mg-status ${item.status?.toLowerCase()}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>{item.fields?.length || 0}</td>
                    <td>
                      <div className="mg-actions">
                        {item.status === "DRAFT" && (
                          <>
                            <button onClick={() => openEdit(item)}>
                              Edit
                            </button>
                            <button onClick={() => publishForm(item._id)}>
                              Publish
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {!forms.length && (
                  <tr>
                    <td colSpan="6" className="mg-empty">
                      No forms found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="mg-overlay">
          <form className="mg-modal fb-builder-modal" onSubmit={saveForm}>
            <div className="mg-modal-heading">
              <div>
                <h2>{editingId ? "Edit Draft Form" : "Create Dynamic Form"}</h2>
                <p>Build your form by adding and arranging fields.</p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <div className="fb-form-info">
              <div>
                <label>Form Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g. Vehicle Claim Form"
                />
              </div>

              <div>
                <label>Insurance Product *</label>
                <select
                  required
                  value={form.productId}
                  onChange={(e) =>
                    setForm({ ...form, productId: e.target.value })
                  }
                >
                  <option value="">Select product</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="fb-builder-layout">
              <aside className="fb-toolbox">
                <h3>Field Types</h3>
                <p>Click to add a field</p>

                {FIELD_TYPES.map((type) => (
                  <button
                    type="button"
                    key={type}
                    className="fb-tool"
                    onClick={() => addField(type)}
                  >
                    <span>＋</span>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </button>
                ))}
              </aside>

              <section className="fb-fields-area">
                <div className="fb-section-heading">
                  <div>
                    <h3>Form Fields</h3>
                    <span>{form.fields.length} fields added</span>
                  </div>

                  <button
                    type="button"
                    className="mg-secondary"
                    onClick={() => {
                      setShowPreview(!showPreview);
                      setPreviewValues({});
                    }}
                  >
                    {showPreview ? "Back to Builder" : "Preview Form"}
                  </button>
                </div>

                {showPreview ? (
                  <div className="fb-preview">
                    <h2>{form.name || "Untitled Form"}</h2>
                    <p>Interactive preview of your claim form</p>

                    {form.fields.map((field, index) => {
                      const visible = evaluateConditions(
                        field.conditions,
                        previewValues
                      );

                      if (!visible) return null;

                      const conditionallyRequired =
                        Array.isArray(field.requiredWhen) &&
                        field.requiredWhen.length > 0 &&
                        evaluateConditions(
                          field.requiredWhen,
                          previewValues
                        );

                      const required =
                        Boolean(field.required) || conditionallyRequired;

                      return (
                        <div
                          className="fb-preview-field"
                          key={field.id || index}
                        >
                          <label>
                            {field.label || "Untitled Field"}
                            {required && <span> *</span>}
                          </label>

                          {renderPreviewField(field, required)}
                        </div>
                      );
                    })}

                    {!form.fields.length && (
                      <p className="mg-empty">
                        Add fields to see the preview.
                      </p>
                    )}

                    <button type="button" disabled>
                      Submit Preview
                    </button>
                  </div>
                ) : (
                  <div className="fb-field-list">
                    {form.fields.map((field, index) => (
                      <div
                        key={field.id || index}
                        className="fb-field-card"
                        draggable
                        onDragStart={() => setDragIndex(index)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => moveField(dragIndex, index)}
                        onDragEnd={() => setDragIndex(null)}
                      >
                        <div className="fb-field-heading">
                          <div className="fb-field-title">
                            <span className="fb-drag">⠿</span>
                            <strong>
                              {field.label || `Field ${index + 1}`}
                            </strong>
                            <small>{field.type}</small>
                          </div>

                          <button
                            type="button"
                            className="fb-remove"
                            onClick={() => removeField(index)}
                          >
                            Remove
                          </button>
                        </div>

                        <div className="fb-field-grid">
                          <div>
                            <label>Field Label *</label>
                            <input
                              required
                              value={field.label}
                              placeholder="e.g. Incident Date"
                              onChange={(e) => {
                                const label = e.target.value;
                                const generatedName = label
                                  .toLowerCase()
                                  .trim()
                                  .replace(/[^a-z0-9]+/g, "_")
                                  .replace(/^_|_$/g, "");

                                setForm((prev) => ({
                                  ...prev,
                                  fields: prev.fields.map((item, i) =>
                                    i === index
                                      ? {
                                          ...item,
                                          label,
                                          name: item.name
                                            ? item.name
                                            : generatedName,
                                        }
                                      : item
                                  ),
                                }));
                              }}
                            />
                          </div>

                          <div>
                            <label>Field Name *</label>
                            <input
                              required
                              value={field.name}
                              placeholder="incidentDate"
                              onChange={(e) =>
                                updateField(
                                  index,
                                  "name",
                                  e.target.value.replace(
                                    /[^a-zA-Z0-9_]/g,
                                    ""
                                  )
                                )
                              }
                            />
                          </div>

                          <div>
                            <label>Field Type</label>
                            <select
                              value={field.type}
                              onChange={(e) =>
                                updateField(index, "type", e.target.value)
                              }
                            >
                              {FIELD_TYPES.map((type) => (
                                <option key={type} value={type}>
                                  {type}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label>Placeholder</label>
                            <input
                              value={field.placeholder || ""}
                              onChange={(e) =>
                                updateField(
                                  index,
                                  "placeholder",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                        </div>

                        {["dropdown", "radio"].includes(field.type) && (
                          <div className="fb-options">
                            <label>Options (comma separated)</label>
                            <input
                              value={(field.options || []).join(", ")}
                              placeholder="Option 1, Option 2, Option 3"
                              onChange={(e) =>
                                handleOptions(index, e.target.value)
                              }
                            />
                          </div>
                        )}

                        <label className="fb-required">
                          <input
                            type="checkbox"
                            checked={Boolean(field.required)}
                            onChange={(e) =>
                              updateField(
                                index,
                                "required",
                                e.target.checked
                              )
                            }
                          />
                          This field is required
                        </label>

                        <div className="fb-logic-panel">
                          <h4>Conditional Logic</h4>
                          <p>
                            Show this field only when the following conditions
                            match.
                          </p>

                          {renderConditionEditor(
                            field,
                            index,
                            "conditions",
                            "Show Field When"
                          )}

                          <div className="fb-logic-divider" />

                          {renderConditionEditor(
                            field,
                            index,
                            "requiredWhen",
                            "Make Field Required When"
                          )}
                        </div>
                      </div>
                    ))}

                    {!form.fields.length && (
                      <div className="fb-empty">
                        <div>＋</div>
                        <h3>No fields added yet</h3>
                        <p>
                          Select a field type from the left panel to start
                          building.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            <div className="fb-settings">
              <label>Additional Form Settings (JSON)</label>
              <textarea
                rows="3"
                value={settings}
                onChange={(e) => setSettings(e.target.value)}
              />
            </div>

            <div className="mg-modal-actions">
              <button
                type="button"
                className="mg-secondary"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>

              <button className="mg-primary" disabled={loading}>
                {loading ? "Saving..." : "Save Form"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}