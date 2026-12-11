const ALLOWED_ROLES = [
    "CLAIMS_OFFICER",
    "REVIEWER",
    "ORGANIZATION_ADMIN",
  ];
  
  const ALLOWED_APPROVAL_TYPES = ["SEQUENTIAL", "PARALLEL"];
  
  const ALLOWED_OPERATORS = [
    "equals",
    "notEquals",
    "greaterThan",
    "lessThan",
    "contains",
    "isEmpty",
    "isNotEmpty",
  ];
  
  const validateWorkflowStages = (stages) => {
    const errors = [];
  
    if (!Array.isArray(stages) || stages.length === 0) {
      return ["At least one workflow stage is required"];
    }
  
    if (stages.length > 20) {
      return ["Maximum 20 workflow stages are allowed"];
    }
  
    const stageKeys = new Set();
    const orders = new Set();
  
    stages.forEach((stage, index) => {
      if (!stage || typeof stage !== "object" || Array.isArray(stage)) {
        errors.push(`Stage ${index + 1} must be an object`);
        return;
      }
  
      if (
        typeof stage.stageKey !== "string" ||
        !/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(stage.stageKey)
      ) {
        errors.push(`Stage ${index + 1}: invalid stageKey`);
      } else if (stageKeys.has(stage.stageKey)) {
        errors.push(`Duplicate stageKey: ${stage.stageKey}`);
      } else {
        stageKeys.add(stage.stageKey);
      }
  
      if (!stage.name || typeof stage.name !== "string") {
        errors.push(`Stage ${index + 1}: name is required`);
      }
  
      if (!ALLOWED_ROLES.includes(stage.assignedRole)) {
        errors.push(`Stage ${index + 1}: invalid assignedRole`);
      }
  
      if (!Number.isInteger(stage.order) || stage.order < 1) {
        errors.push(`Stage ${index + 1}: order must be a positive integer`);
      } else if (orders.has(stage.order)) {
        errors.push(`Duplicate stage order: ${stage.order}`);
      } else {
        orders.add(stage.order);
      }
  
      if (!ALLOWED_APPROVAL_TYPES.includes(stage.approvalType)) {
        errors.push(`Stage ${index + 1}: invalid approvalType`);
      }
  
      if (
        stage.conditions !== undefined &&
        !Array.isArray(stage.conditions)
      ) {
        errors.push(`Stage ${index + 1}: conditions must be an array`);
      }
  
      (stage.conditions || []).forEach((condition) => {
        if (
          !condition ||
          typeof condition !== "object" ||
          typeof condition.field !== "string" ||
          !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(condition.field) ||
          !ALLOWED_OPERATORS.includes(condition.operator)
        ) {
          errors.push(`Stage ${index + 1}: invalid condition`);
        }
  
        if (
          ["greaterThan", "lessThan"].includes(condition.operator) &&
          !Number.isFinite(Number(condition.value))
        ) {
          errors.push(
            `Stage ${index + 1}: comparison value must be numeric`
          );
        }
      });
    });
  
    if (stages.length && !stages.some(
      (stage) =>
        stage &&
        Array.isArray(stage.conditions) &&
        stage.conditions.length === 0
    )) {
      errors.push("At least one unconditional stage is required");
    }
  
    return [...new Set(errors)];
  };
  
  // Evaluate one condition
  const evaluateWorkflowCondition = (condition, data) => {
    const actual = data[condition.field];
    const expected = condition.value;
  
    switch (condition.operator) {
      case "equals":
        return actual === expected;
  
      case "notEquals":
        return actual !== expected;
  
      case "greaterThan":
        return (
          actual !== undefined &&
          actual !== null &&
          actual !== "" &&
          Number(actual) > Number(expected)
        );
  
      case "lessThan":
        return (
          actual !== undefined &&
          actual !== null &&
          actual !== "" &&
          Number(actual) < Number(expected)
        );
  
      case "contains":
        if (Array.isArray(actual)) {
          return actual.includes(expected);
        }
  
        return typeof actual === "string" &&
          actual.includes(String(expected));
  
      case "isEmpty":
        return (
          actual === undefined ||
          actual === null ||
          actual === "" ||
          (Array.isArray(actual) && actual.length === 0)
        );
  
      case "isNotEmpty":
        return !evaluateWorkflowCondition(
          { field: condition.field, operator: "isEmpty" },
          data
        );
  
      default:
        return false;
    }
  };
  
  // Check whether a stage should execute
  const shouldExecuteStage = (stage, claimData) => {
    const conditions = stage.conditions || [];
  
    return conditions.every((condition) =>
      evaluateWorkflowCondition(condition, claimData)
    );
  };
  
  // Get applicable stages in order
  const getApplicableStages = (stages, claimData) => {
    return [...stages]
      .sort((a, b) => a.order - b.order)
      .filter((stage) => shouldExecuteStage(stage, claimData));
  };
  
  module.exports = {
    validateWorkflowStages,
    evaluateWorkflowCondition,
    shouldExecuteStage,
    getApplicableStages,
  };