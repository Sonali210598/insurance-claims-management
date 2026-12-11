import { useMemo, useState } from "react";

const checkCondition = (condition, values) => {
  const actual = values[condition.field];
  const expected = condition.value;

  switch (condition.operator) {
    case "equals":
      return actual === expected;

    case "notEquals":
      return actual !== expected;

    case "greaterThan":
      return actual !== "" && Number(actual) > Number(expected);

    case "lessThan":
      return actual !== "" && Number(actual) < Number(expected);

    case "contains":
      return Array.isArray(actual)
        ? actual.includes(expected)
        : String(actual || "").includes(String(expected));

    case "isEmpty":
      return actual === undefined || actual === null || actual === "";

    case "isNotEmpty":
      return actual !== undefined && actual !== null && actual !== "";

    default:
      return false;
  }
};

const conditionsMatch = (conditions = [], values) =>
  conditions.every((condition) => checkCondition(condition, values));

const calculateFormValues = (fields, inputValues) => {
  const values = { ...inputValues };
  const calculations = fields.filter((field) => field.calculation);
  const completed = new Set();

  const calculate = (field) => {
    if (completed.has(field.name)) return;

    const config = field.calculation;
    const numbers = config.fields.map((name) => {
      const dependency = fields.find((item) => item.name === name);

      if (dependency?.calculation) {
        calculate(dependency);
      }

      return Number(values[name]);
    });

    let result;

    switch (config.operator) {
      case "sum":
        result = numbers.reduce((a, b) => a + b, 0);
        break;
      case "subtract":
        result = numbers.slice(1).reduce((a, b) => a - b, numbers[0]);
        break;
      case "multiply":
        result = numbers.reduce((a, b) => a * b, 1);
        break;
      case "divide":
        if (numbers.slice(1).some((number) => number === 0)) {
          result = "";
          break;
        }
        result = numbers.slice(1).reduce((a, b) => a / b, numbers[0]);
        break;
      default:
        result = "";
    }

    values[field.name] = Number.isFinite(result) ? result : "";
    completed.add(field.name);
  };

  calculations.forEach(calculate);

  return values;
};

export default function DynamicForm({ form, onSubmit }) {
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const fields = form?.fields || [];

  const calculatedValues = useMemo(
    () => calculateFormValues(fields, values),
    [fields, values]
  );

  const visibleFields = useMemo(
    () =>
      fields.filter((field) =>
        conditionsMatch(field.conditions || [], calculatedValues)
      ),
    [fields, calculatedValues]
  );

  const updateValue = (name, value) => {
    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const isRequired = (field) => {
    if (field.required) return true;

    return field.requiredWhen
      ? conditionsMatch(field.requiredWhen, calculatedValues)
      : false;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const newErrors = {};

    visibleFields.forEach((field) => {
      const value = calculatedValues[field.name];
      const empty =
        value === undefined ||
        value === null ||
        value === "" ||
        (Array.isArray(value) && value.length === 0);

      if (isRequired(field) && empty) {
        newErrors[field.name] = `${field.label} is required`;
      }
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setSubmitting(true);

      // Backend will perform final validation
      await onSubmit(calculatedValues);
    } catch (error) {
      setErrors({
        form: error.message || "Unable to submit form",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const renderField = (field) => {
    const commonProps = {
      id: field.name,
      name: field.name,
      required: isRequired(field),
      disabled: Boolean(field.calculation),
    };

    switch (field.type) {
      case "textarea":
        return (
          <textarea
            {...commonProps}
            value={calculatedValues[field.name] || ""}
            onChange={(e) => updateValue(field.name, e.target.value)}
          />
        );

      case "dropdown":
        return (
          <select
            {...commonProps}
            value={values[field.name] || ""}
            onChange={(e) => updateValue(field.name, e.target.value)}
          >
            <option value="">Select an option</option>
            {(field.options || []).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        );

      case "radio":
        return (
          <div className="radio-options">
            {(field.options || []).map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name={field.name}
                  value={option}
                  checked={values[field.name] === option}
                  onChange={() => updateValue(field.name, option)}
                />
                {option}
              </label>
            ))}
          </div>
        );

      case "checkbox":
        return (
          <input
            {...commonProps}
            type="checkbox"
            checked={Boolean(values[field.name])}
            onChange={(e) => updateValue(field.name, e.target.checked)}
          />
        );

      case "file":
        return (
          <input
            {...commonProps}
            type="file"
            onChange={(e) =>
              updateValue(field.name, e.target.files?.[0] || null)
            }
          />
        );

      default:
        return (
          <input
            {...commonProps}
            type={field.type === "date" ? "date" : field.type}
            value={values[field.name] || ""}
            onChange={(e) => updateValue(field.name, e.target.value)}
            min={field.validation?.min}
            max={field.validation?.max}
          />
        );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="dynamic-form">
      <h2>{form.name}</h2>

      {form.description && <p>{form.description}</p>}

      {errors.form && <p className="form-error">{errors.form}</p>}

      {visibleFields.map((field) => (
        <div className="form-field" key={field.name}>
          <label htmlFor={field.name}>
            {field.label}
            {isRequired(field) && <span> *</span>}
          </label>

          {renderField(field)}

          {errors[field.name] && (
            <p className="field-error">{errors[field.name]}</p>
          )}
        </div>
      ))}

      <button type="submit" disabled={submitting}>
        {submitting
          ? "Submitting..."
          : form.settings?.submitButtonText || "Submit"}
      </button>
    </form>
  );
}