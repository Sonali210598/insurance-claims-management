const ALLOWED_OPERATORS = [
    "equals",
    "notEquals",
    "greaterThan",
    "lessThan",
    "contains",
    "isEmpty",
    "isNotEmpty",
  ];
  
  const CALCULATION_OPERATORS = [
    "sum",
    "subtract",
    "multiply",
    "divide",
  ];
  
  const ALLOWED_TYPES = [
    "text",
    "number",
    "date",
    "dropdown",
    "checkbox",
    "radio",
    "file",
    "textarea",
  ];
  
  // Check one condition
  const evaluateCondition = (condition, values) => {
    const actualValue = values[condition.field];
    const expectedValue = condition.value;
  
    switch (condition.operator) {
      case "equals":
        return actualValue === expectedValue;
  
      case "notEquals":
        return actualValue !== expectedValue;
  
      case "greaterThan":
        return (
          actualValue !== "" &&
          actualValue !== null &&
          actualValue !== undefined &&
          Number(actualValue) > Number(expectedValue)
        );
  
      case "lessThan":
        return (
          actualValue !== "" &&
          actualValue !== null &&
          actualValue !== undefined &&
          Number(actualValue) < Number(expectedValue)
        );
  
      case "contains":
        if (Array.isArray(actualValue)) {
          return actualValue.includes(expectedValue);
        }
  
        return typeof actualValue === "string" &&
          actualValue.includes(String(expectedValue));
  
      case "isEmpty":
        return (
          actualValue === undefined ||
          actualValue === null ||
          actualValue === "" ||
          (Array.isArray(actualValue) && actualValue.length === 0)
        );
  
      case "isNotEmpty":
        return !evaluateCondition(
          { field: condition.field, operator: "isEmpty" },
          values
        );
  
      default:
        return false;
    }
  };
  
  // All conditions must be true (AND)
  const evaluateConditions = (conditions = [], values) => {
    if (!conditions.length) return true;
  
    return conditions.every((condition) =>
      evaluateCondition(condition, values)
    );
  };
  
  // Check whether a field should be visible
  const isFieldVisible = (field, values) => {
    return evaluateConditions(field.conditions || [], values);
  };
  
  // Check whether a field is required
  const isFieldRequired = (field, values) => {
    if (field.required) return true;
  
    if (field.requiredWhen) {
      return evaluateConditions(field.requiredWhen, values);
    }
  
    return false;
  };
  
  // Calculate values without using eval()
  const calculateValues = (fields, inputValues) => {
    const values = { ...inputValues };
    const fieldMap = new Map(fields.map((field) => [field.name, field]));
    const calculating = new Set();
    const calculated = new Set();
  
    const calculateField = (fieldName) => {
      const field = fieldMap.get(fieldName);
  
      if (!field || !field.calculation) return values[fieldName];
  
      if (calculated.has(fieldName)) return values[fieldName];
  
      if (calculating.has(fieldName)) {
        throw new Error("Circular calculation dependency detected");
      }
  
      calculating.add(fieldName);
  
      const { operator, fields: dependencies } = field.calculation;
  
      const numbers = dependencies.map((dependency) => {
        const dependencyField = fieldMap.get(dependency);
  
        if (dependencyField?.calculation) {
          calculateField(dependency);
        }
  
        const value = Number(values[dependency]);
  
        if (
          values[dependency] === "" ||
          values[dependency] === null ||
          values[dependency] === undefined ||
          !Number.isFinite(value)
        ) {
          throw new Error(`Invalid calculation value: ${dependency}`);
        }
  
        return value;
      });
  
      let result;
  
      switch (operator) {
        case "sum":
          result = numbers.reduce((total, number) => total + number, 0);
          break;
  
        case "subtract":
          result = numbers.slice(1).reduce(
            (total, number) => total - number,
            numbers[0]
          );
          break;
  
        case "multiply":
          result = numbers.reduce((total, number) => total * number, 1);
          break;
  
        case "divide":
          if (numbers.slice(1).some((number) => number === 0)) {
            throw new Error("Division by zero is not allowed");
          }
  
          result = numbers.slice(1).reduce(
            (total, number) => total / number,
            numbers[0]
          );
          break;
  
        default:
          throw new Error("Unsupported calculation operator");
      }
  
      if (!Number.isFinite(result)) {
        throw new Error(`Invalid calculated result for ${fieldName}`);
      }
  
      values[fieldName] = result;
      calculating.delete(fieldName);
      calculated.add(fieldName);
  
      return result;
    };
  
    fields.forEach((field) => {
      if (field.calculation) {
        calculateField(field.name);
      }
    });
  
    return values;
  };
  
  // Check unknown references and circular dependencies
  const validateFieldDefinitions = (fields) => {
    const errors = [];
  
    if (!Array.isArray(fields) || fields.length === 0) {
      return ["At least one field is required"];
    }
  
    if (fields.length > 100) {
      return ["Maximum 100 fields are allowed"];
    }
  
    const fieldMap = new Map();
  
    fields.forEach((field, index) => {
      if (!field || typeof field !== "object" || Array.isArray(field)) {
        errors.push(`Field ${index + 1} must be an object`);
        return;
      }
  
      if (
        typeof field.name !== "string" ||
        !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(field.name)
      ) {
        errors.push(`Field ${index + 1} has an invalid name`);
        return;
      }
  
      if (fieldMap.has(field.name)) {
        errors.push(`Duplicate field name: ${field.name}`);
      } else {
        fieldMap.set(field.name, field);
      }
  
      if (!field.label || typeof field.label !== "string") {
        errors.push(`Field ${index + 1}: label is required`);
      }
  
      if (!ALLOWED_TYPES.includes(field.type)) {
        errors.push(`Field ${index + 1}: invalid field type`);
      }
  
      if (field.required !== undefined && typeof field.required !== "boolean") {
        errors.push(`Field ${index + 1}: required must be boolean`);
      }
  
      if (
        ["dropdown", "radio"].includes(field.type) &&
        (!Array.isArray(field.options) ||
          field.options.length === 0 ||
          field.options.some(
            (option) => typeof option !== "string" || !option.trim()
          ))
      ) {
        errors.push(`Field ${index + 1}: options are required`);
      }
  
      ["conditions", "requiredWhen"].forEach((key) => {
        if (field[key] !== undefined && !Array.isArray(field[key])) {
          errors.push(`Field ${index + 1}: ${key} must be an array`);
        }
      });
  
      ["conditions", "requiredWhen"].forEach((key) => {
        const rules = field[key];
      
        if (rules === undefined) return;
      
        if (!Array.isArray(rules)) return;
      
        rules.forEach((condition) => {
          if (
            !condition ||
            typeof condition !== "object" ||
            typeof condition.field !== "string" ||
            !ALLOWED_OPERATORS.includes(condition.operator)
          ) {
            errors.push(`Field ${index + 1}: invalid ${key} condition`);
            return;
          }
      
          if (
            !fieldMap.has(condition.field) ||
            condition.field === field.name
          ) {
            errors.push(
              `Field ${index + 1}: invalid condition reference`
            );
          }
      
          if (
            !["isEmpty", "isNotEmpty"].includes(condition.operator) &&
            !Object.prototype.hasOwnProperty.call(condition, "value")
          ) {
            errors.push(
              `Field ${index + 1}: condition value is required`
            );
          }
        });
      });
      if (field.calculation) {
        const calculation = field.calculation;
  
        if (
          !["number"].includes(field.type) ||
          !CALCULATION_OPERATORS.includes(calculation.operator) ||
          !Array.isArray(calculation.fields) ||
          calculation.fields.length < 2 ||
          calculation.fields.some((name) => typeof name !== "string")
        ) {
          errors.push(`Field ${index + 1}: invalid calculation configuration`);
        }
      }
    });
  
    // Build dependency graph
    const graph = new Map();
  
    fields.forEach((field) => {
      if (!field || typeof field.name !== "string") return;
  
      const dependencies = [
        ...(field.conditions || []),
        ...(field.requiredWhen || []),
      ].map((condition) => condition.field);
  
      if (field.calculation?.fields) {
        dependencies.push(...field.calculation.fields);
      }
  
      graph.set(field.name, dependencies);
  
      dependencies.forEach((dependency) => {
        if (!fieldMap.has(dependency)) {
          errors.push(
            `${field.name} references unknown field: ${dependency}`
          );
        }
      });
    });
  
    // Detect circular dependencies
    const visiting = new Set();
    const visited = new Set();
  
    const hasCycle = (name) => {
      if (visiting.has(name)) return true;
      if (visited.has(name)) return false;
  
      visiting.add(name);
  
      for (const dependency of graph.get(name) || []) {
        if (graph.has(dependency) && hasCycle(dependency)) {
          return true;
        }
      }
  
      visiting.delete(name);
      visited.add(name);
  
      return false;
    };
  
    for (const name of graph.keys()) {
      if (hasCycle(name)) {
        errors.push("Circular field dependency detected");
        break;
      }
    }
  
    return [...new Set(errors)];
  };
  
  // Validate submitted form data
  const validateSubmission = (fields, inputValues) => {
    let values;
  
    try {
      values = calculateValues(fields, inputValues);
    } catch (error) {
      return {
        valid: false,
        errors: [error.message],
        values: inputValues,
      };
    }
  
    const errors = [];
    const visibleFields = fields.filter((field) =>
      isFieldVisible(field, values)
    );
    const visibleNames = new Set(
        visibleFields.map((field) => field.name)
      );
      
      const safeValues = Object.fromEntries(
        Object.entries(values).filter(([name]) => visibleNames.has(name))
      );
    visibleFields.forEach((field) => {
      const value = values[field.name];
      const empty =
        value === undefined ||
        value === null ||
        value === "" ||
        (Array.isArray(value) && value.length === 0);
  
      if (isFieldRequired(field, values) && empty) {
        errors.push(`${field.label} is required`);
        return;
      }
  
      if (empty || field.calculation) return;
  
      if (field.type === "number" && !Number.isFinite(Number(value))) {
        errors.push(`${field.label} must be a valid number`);
        return;
      }
  
      if (
        ["text", "textarea", "dropdown", "radio", "date"].includes(field.type) &&
        typeof value !== "string"
      ) {
        errors.push(`${field.label} must be a valid string`);
        return;
      }
  
      if (field.type === "checkbox" && typeof value !== "boolean") {
        errors.push(`${field.label} must be true or false`);
        return;
      }
  
      if (
        ["dropdown", "radio"].includes(field.type) &&
        !field.options.includes(value)
      ) {
        errors.push(`${field.label} has an invalid option`);
      }
  
      const validation = field.validation || {};
  
      if (field.type === "number") {
        const number = Number(value);
  
        if (validation.min !== undefined && number < validation.min) {
          errors.push(`${field.label} must be at least ${validation.min}`);
        }
  
        if (validation.max !== undefined && number > validation.max) {
          errors.push(`${field.label} cannot exceed ${validation.max}`);
        }
      }
  
      if (["text", "textarea"].includes(field.type)) {
        if (
          validation.minLength !== undefined &&
          value.length < validation.minLength
        ) {
          errors.push(
            `${field.label} must contain at least ${validation.minLength} characters`
          );
        }
  
        if (
          validation.maxLength !== undefined &&
          value.length > validation.maxLength
        ) {
          errors.push(
            `${field.label} cannot exceed ${validation.maxLength} characters`
          );
        }
      }
    });
  
    return {
      valid: errors.length === 0,
      errors,
      values:safeValues,
      visibleFields: visibleFields.map((field) => field.name),
    };
  };
  
  module.exports = {
    evaluateCondition,
    evaluateConditions,
    isFieldVisible,
    isFieldRequired,
    calculateValues,
    validateFieldDefinitions,
    validateSubmission,
  };