
require("dotenv").config();

const mongoose = require("mongoose");

const connectDB = require("../database/mongodb");

const Organization = require("../model/Organization");
const User = require("../model/User");
const InsuranceProduct = require("../model/InsuranceProduct");
const Form = require("../model/Form");
const Workflow = require("../model/Workflow");
const Claim = require("../model/Claim");

// Demo organizations
const organizations = [
  {
    name: "ABC Insurance",
    slug: "abc-insurance",
    email: "contact@abcinsurance.com",
    phone: "9876543210",
    address: "Surat, Gujarat"
  },
  {
    name: "Star Insurance",
    slug: "star-insurance",
    email: "contact@starinsurance.com",
    phone: "9876543211",
    address: "Ahmedabad, Gujarat"
  },
  {
    name: "SecureLife Insurance",
    slug: "securelife-insurance",
    email: "contact@securelife.com",
    phone: "9876543212",
    address: "Vadodara, Gujarat"
  }
];

// Five demo insurance products
const productData = [
  {
    name: "Car Insurance",
    type: "VEHICLE",
    coverageLimit: 500000,
    description: "Vehicle damage and accident coverage",
    requiredDocuments: ["Driving License", "RC Book", "Damage Photos"]
  },
  {
    name: "Bike Insurance",
    type: "VEHICLE",
    coverageLimit: 200000,
    description: "Two wheeler insurance coverage",
    requiredDocuments: ["Driving License", "RC Book"]
  },
  {
    name: "Home Insurance",
    type: "PROPERTY",
    coverageLimit: 1000000,
    description: "Home and property damage coverage",
    requiredDocuments: ["Property Documents", "Damage Photos"]
  },
  {
    name: "Travel Insurance",
    type: "TRAVEL",
    coverageLimit: 300000,
    description: "Travel emergency and baggage coverage",
    requiredDocuments: ["Passport", "Travel Tickets"]
  },
  {
    name: "Commercial Property Insurance",
    type: "PROPERTY",
    coverageLimit: 2000000,
    description: "Commercial property protection",
    requiredDocuments: ["Property Documents", "Business Proof"]
  }
];

// Dynamic form fields
const getFormFields = (productType) => {
  const commonFields = [
    {
      name: "incidentDate",
      label: "Incident Date",
      type: "date",
      required: true
    },
    {
      name: "requestedAmount",
      label: "Requested Amount",
      type: "number",
      required: true,
      validation: {
        min: 1
      }
    },
    {
      name: "description",
      label: "Incident Description",
      type: "text",
      required: true
    }
  ];

  if (productType === "VEHICLE") {
    return [
      {
        name: "vehicleNumber",
        label: "Vehicle Number",
        type: "text",
        required: true
      },
      {
        name: "accident",
        label: "Was there an accident?",
        type: "radio",
        required: true,
        options: ["yes", "no"]
      },
      {
        name: "accidentLocation",
        label: "Accident Location",
        type: "text",
        required: true,
        conditions: [
          {
            field: "accident",
            operator: "equals",
            value: "yes"
          }
        ]
      },
      ...commonFields
    ];
  }

  if (productType === "PROPERTY") {
    return [
      {
        name: "propertyAddress",
        label: "Property Address",
        type: "text",
        required: true
      },
      {
        name: "damageType",
        label: "Damage Type",
        type: "dropdown",
        required: true,
        options: ["Fire", "Flood", "Theft", "Other"]
      },
      ...commonFields
    ];
  }

  return [
    {
      name: "destination",
      label: "Travel Destination",
      type: "text",
      required: true
    },
    {
      name: "travelStartDate",
      label: "Travel Start Date",
      type: "date",
      required: true
    },
    ...commonFields
  ];
};

// Demo workflow stages
const getWorkflowStages = () => [
  {
    stageName: "Initial Review",
    assignedRole: "CLAIMS_OFFICER",
    order: 1,
    approvalType: "SEQUENTIAL",
    conditions: []
  },
  {
    stageName: "Senior Approval",
    assignedRole: "REVIEWER",
    order: 2,
    approvalType: "SEQUENTIAL",
    conditions: [
      {
        field: "requestedAmount",
        operator: "greaterThan",
        value: 100000
      }
    ]
  }
];

// Main seeder
const seedDatabase = async () => {
  try {
    await connectDB();

    console.log("Clearing existing demo database...");

    // Use only on a dedicated local demo database.
    await Promise.all([
      Organization.deleteMany({}),
      User.deleteMany({}),
      InsuranceProduct.deleteMany({}),
      Form.deleteMany({}),
      Workflow.deleteMany({}),
      Claim.deleteMany({})
    ]);

    // 1. Create organizations
    const createdOrganizations = await Organization.insertMany(
      organizations
    );

    console.log("3 Organizations created");

    // 2. Create users
    const createdUsers = [];

    const superAdmin = await User.create({
      name: "Super Admin",
      email: "superadmin@platform.com",
      password: "Admin@123",
      role: "SUPER_ADMIN",
      organizationId: null
    });

    createdUsers.push(superAdmin);

    const organizationUsers = [];

    for (const organization of createdOrganizations) {
      const prefix = organization.slug.split("-")[0];

      const users = [
        {
          name: `${organization.name} Admin`,
          email: `admin@${prefix}.com`,
          password: "Admin@123",
          role: "ORGANIZATION_ADMIN"
        },
        {
          name: `${organization.name} Officer`,
          email: `officer@${prefix}.com`,
          password: "Admin@123",
          role: "CLAIMS_OFFICER"
        },
        {
          name: `${organization.name} Reviewer`,
          email: `reviewer@${prefix}.com`,
          password: "Admin@123",
          role: "REVIEWER"
        },
        {
          name: `${organization.name} Customer 1`,
          email: `customer1@${prefix}.com`,
          password: "Admin@123",
          role: "CUSTOMER"
        },
        {
          name: `${organization.name} Customer 2`,
          email: `customer2@${prefix}.com`,
          password: "Admin@123",
          role: "CUSTOMER"
        }
      ];

      for (const userData of users) {
        const user = await User.create({
          ...userData,
          organizationId: organization._id
        });

        createdUsers.push(user);
        organizationUsers.push(user);
      }
    }

    // One additional customer to reach 20 users
    const extraCustomer = await User.create({
      name: "ABC Customer 3",
      email: "customer3@abc.com",
      password: "Admin@123",
      role: "CUSTOMER",
      organizationId: createdOrganizations[0]._id
    });

    createdUsers.push(extraCustomer);

    console.log(`${createdUsers.length} Users created`);

    // 3. Create insurance products
    const productOrganizationIndexes = [0, 0, 1, 1, 2];

    const createdProducts = [];

    for (let i = 0; i < productData.length; i++) {
      const product = await InsuranceProduct.create({
        ...productData[i],
        organizationId:
          createdOrganizations[productOrganizationIndexes[i]]._id
      });

      createdProducts.push(product);
    }

    console.log(`${createdProducts.length} Products created`);

    // 4. Create dynamic forms
    const createdForms = [];

    for (const product of createdProducts) {
      const form = await Form.create({
        organizationId: product.organizationId,
        productId: product._id,
        name: `${product.name} Claim Form`,
        version: 1,
        status: "PUBLISHED",
        fields: getFormFields(product.type),
        settings: {
          allowDraft: true,
          allowFileUpload: true
        },
        publishedAt: new Date()
      });

      createdForms.push(form);
    }

    console.log(`${createdForms.length} Forms created`);

    // 5. Create workflows
    const createdWorkflows = [];

    for (const product of createdProducts) {
      const workflow = await Workflow.create({
        organizationId: product.organizationId,
        productId: product._id,
        name: `${product.name} Approval Workflow`,
        version: 1,
        status: "PUBLISHED",
        stages: getWorkflowStages(),
        rules: [
          {
            field: "requestedAmount",
            operator: "greaterThan",
            value: 100000,
            action: "REQUIRE_SENIOR_APPROVAL"
          }
        ],
        slaHours: 48,
        publishedAt: new Date()
      });

      createdWorkflows.push(workflow);
    }

    console.log(`${createdWorkflows.length} Workflows created`);

    // 6. Create 100 claims
    const claimStatuses = [
      "DRAFT",
      "SUBMITTED",
      "UNDER_REVIEW",
      "INFO_REQUESTED",
      "APPROVED",
      "REJECTED"
    ];

    const statusDistribution = [
      10, 20, 30, 10, 20, 10
    ];

    const createdClaims = [];

    for (let i = 0; i < 100; i++) {
      const productIndex = i % createdProducts.length;

      const product = createdProducts[productIndex];
      const form = createdForms[productIndex];
      const workflow = createdWorkflows[productIndex];

      const organization = createdOrganizations.find(
        org => org._id.toString() === product.organizationId.toString()
      );

      const customer = createdUsers.find(
        user =>
          user.role === "CUSTOMER" &&
          user.organizationId.toString() ===
            organization._id.toString()
      );

      const officer = createdUsers.find(
        user =>
          user.role === "CLAIMS_OFFICER" &&
          user.organizationId.toString() ===
            organization._id.toString()
      );

      const reviewer = createdUsers.find(
        user =>
          user.role === "REVIEWER" &&
          user.organizationId.toString() ===
            organization._id.toString()
      );

      let status = "DRAFT";
      let counter = i;

      for (let j = 0; j < statusDistribution.length; j++) {
        if (counter < statusDistribution[j]) {
          status = claimStatuses[j];
          break;
        }

        counter -= statusDistribution[j];
      }

      const requestedAmount =
        Math.floor(Math.random() * 90000) + 10000;

      const now = new Date();

      const createdAt = new Date(
        now.getTime() - (i + 1) * 86400000
      );

      const submittedAt =
        status === "DRAFT" ? null : createdAt;

      const isCompleted = [
        "APPROVED",
        "REJECTED"
      ].includes(status);

      const claim = await Claim.create({
        claimNumber: `CLM-${String(i + 1).padStart(5, "0")}`,

        organizationId: organization._id,

        customerId: customer._id,

        productId: product._id,

        formId: form._id,

        formVersion: form.version,

        workflowId: workflow._id,

        workflowVersion: workflow.version,

        formSnapshot: form.toObject(),

        workflowSnapshot: workflow.toObject(),

        claimData: {
          requestedAmount,
          description: `Demo claim ${i + 1}`,
          incidentDate: createdAt,
          vehicleNumber:
            product.type === "VEHICLE"
              ? `GJ05AB${1000 + i}`
              : undefined,
          destination:
            product.type === "TRAVEL"
              ? "Mumbai"
              : undefined,
          propertyAddress:
            product.type === "PROPERTY"
              ? "Surat, Gujarat"
              : undefined
        },

        requestedAmount,

        approvedAmount:
          status === "APPROVED"
            ? requestedAmount * 0.9
            : 0,

        status,

        currentStage:
          status === "DRAFT" ? 0 : 1,

        assignedTo:
          status === "DRAFT" || isCompleted
            ? null
            : status === "UNDER_REVIEW" ||
              status === "INFO_REQUESTED"
              ? officer._id
              : reviewer._id,

        submittedAt,

        completedAt: isCompleted ? now : null,

        dueAt: new Date(
          createdAt.getTime() + 48 * 60 * 60 * 1000
        ),

        rejectionReason:
          status === "REJECTED"
            ? "Insufficient supporting evidence"
            : "",

        history: [
          {
            action: "CLAIM_CREATED",
            performedBy: customer._id,
            timestamp: createdAt
          }
        ]
      });

      createdClaims.push(claim);
    }

    console.log(`${createdClaims.length} Claims created`);

    console.log("\n========== SEED SUMMARY ==========");
    console.log("Organizations:", createdOrganizations.length);
    console.log("Users:", createdUsers.length);
    console.log("Products:", createdProducts.length);
    console.log("Forms:", createdForms.length);
    console.log("Workflows:", createdWorkflows.length);
    console.log("Claims:", createdClaims.length);
    console.log("=================================");

    console.log("\nDatabase seeding completed successfully!");

    await mongoose.connection.close();
    process.exit(0);

  } catch (error) {
    console.error("Seeder Error:", error);

    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDatabase();
