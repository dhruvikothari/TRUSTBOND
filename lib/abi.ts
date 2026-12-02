// Generated from out/TrustBond.sol/TrustBond.json. Regenerate after contract changes.
export const trustBondABI = [
  {
    type: "function",
    name: "DISPUTE_REVIEW_PERIOD",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "acceptTask",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "approveResult",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "availableBond",
    inputs: [
      {
        name: "provider",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "cancelTask",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "claimDisputeTimeout",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "claimReviewTimeout",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "claimWorkTimeout",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "createTask",
    inputs: [
      {
        name: "input",
        type: "tuple",
        internalType: "struct TrustBond.CreateTaskInput",
        components: [
          {
            name: "metadataURI",
            type: "string",
            internalType: "string",
          },
          {
            name: "metadataHash",
            type: "bytes32",
            internalType: "bytes32",
          },
          {
            name: "criteriaHash",
            type: "bytes32",
            internalType: "bytes32",
          },
          {
            name: "reviewer",
            type: "address",
            internalType: "address",
          },
          {
            name: "acceptanceDeadline",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "workDeadline",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "reviewPeriod",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "bondRequirement",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "maxBondForfeiture",
            type: "uint256",
            internalType: "uint256",
          },
        ],
      },
    ],
    outputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "credits",
    inputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "depositBond",
    inputs: [],
    outputs: [],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "expireTask",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "getProvider",
    inputs: [
      {
        name: "provider",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "tuple",
        internalType: "struct TrustBond.Provider",
        components: [
          {
            name: "registered",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "metadataURI",
            type: "string",
            internalType: "string",
          },
          {
            name: "metadataHash",
            type: "bytes32",
            internalType: "bytes32",
          },
          {
            name: "totalBond",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "reservedBond",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "tasksAccepted",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "tasksCompleted",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "onTimeCompletions",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "clientApprovals",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "disputesWon",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "disputesLost",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "disputesSplit",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "ratingSum",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "ratingCount",
            type: "uint256",
            internalType: "uint256",
          },
        ],
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getTask",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "tuple",
        internalType: "struct TrustBond.Task",
        components: [
          {
            name: "client",
            type: "address",
            internalType: "address",
          },
          {
            name: "provider",
            type: "address",
            internalType: "address",
          },
          {
            name: "reviewer",
            type: "address",
            internalType: "address",
          },
          {
            name: "state",
            type: "uint8",
            internalType: "enum TrustBond.State",
          },
          {
            name: "settlementReason",
            type: "uint8",
            internalType: "enum TrustBond.SettlementReason",
          },
          {
            name: "payment",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "acceptanceDeadline",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "workDeadline",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "reviewPeriod",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "bondRequirement",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "maxBondForfeiture",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "createdAt",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "acceptedAt",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "submittedAt",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "reviewDeadline",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "disputeOpenedAt",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "settledAt",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "metadataURI",
            type: "string",
            internalType: "string",
          },
          {
            name: "metadataHash",
            type: "bytes32",
            internalType: "bytes32",
          },
          {
            name: "criteriaHash",
            type: "bytes32",
            internalType: "bytes32",
          },
          {
            name: "resultURI",
            type: "string",
            internalType: "string",
          },
          {
            name: "resultHash",
            type: "bytes32",
            internalType: "bytes32",
          },
          {
            name: "evidenceURI",
            type: "string",
            internalType: "string",
          },
          {
            name: "evidenceHash",
            type: "bytes32",
            internalType: "bytes32",
          },
          {
            name: "rationaleURI",
            type: "string",
            internalType: "string",
          },
          {
            name: "rationaleHash",
            type: "bytes32",
            internalType: "bytes32",
          },
          {
            name: "providerPayout",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "clientRefund",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "bondForfeited",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "rating",
            type: "uint8",
            internalType: "uint8",
          },
        ],
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "openDispute",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "evidenceURI",
        type: "string",
        internalType: "string",
      },
      {
        name: "evidenceHash",
        type: "bytes32",
        internalType: "bytes32",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "providerAt",
    inputs: [
      {
        name: "index",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "providerCount",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "rateTask",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "rating",
        type: "uint8",
        internalType: "uint8",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "registerProvider",
    inputs: [
      {
        name: "metadataURI",
        type: "string",
        internalType: "string",
      },
      {
        name: "metadataHash",
        type: "bytes32",
        internalType: "bytes32",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "resolveDispute",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "providerBps",
        type: "uint16",
        internalType: "uint16",
      },
      {
        name: "forfeiture",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "rationaleURI",
        type: "string",
        internalType: "string",
      },
      {
        name: "rationaleHash",
        type: "bytes32",
        internalType: "bytes32",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "submitResult",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "resultURI",
        type: "string",
        internalType: "string",
      },
      {
        name: "resultHash",
        type: "bytes32",
        internalType: "bytes32",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "taskCount",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "updateProvider",
    inputs: [
      {
        name: "metadataURI",
        type: "string",
        internalType: "string",
      },
      {
        name: "metadataHash",
        type: "bytes32",
        internalType: "bytes32",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "withdrawBond",
    inputs: [
      {
        name: "amount",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "withdrawCredits",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "event",
    name: "BondDeposited",
    inputs: [
      {
        name: "provider",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "amount",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "BondWithdrawn",
    inputs: [
      {
        name: "provider",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "amount",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "CreditsWithdrawn",
    inputs: [
      {
        name: "account",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "amount",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "DisputeOpened",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "evidenceURI",
        type: "string",
        indexed: false,
        internalType: "string",
      },
      {
        name: "evidenceHash",
        type: "bytes32",
        indexed: false,
        internalType: "bytes32",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "ProviderRegistered",
    inputs: [
      {
        name: "provider",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "metadataURI",
        type: "string",
        indexed: false,
        internalType: "string",
      },
      {
        name: "metadataHash",
        type: "bytes32",
        indexed: false,
        internalType: "bytes32",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "ProviderUpdated",
    inputs: [
      {
        name: "provider",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "metadataURI",
        type: "string",
        indexed: false,
        internalType: "string",
      },
      {
        name: "metadataHash",
        type: "bytes32",
        indexed: false,
        internalType: "bytes32",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "ResultApproved",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "client",
        type: "address",
        indexed: true,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "ResultSubmitted",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "resultURI",
        type: "string",
        indexed: false,
        internalType: "string",
      },
      {
        name: "resultHash",
        type: "bytes32",
        indexed: false,
        internalType: "bytes32",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "ReviewerDecision",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "reviewer",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "providerBps",
        type: "uint16",
        indexed: false,
        internalType: "uint16",
      },
      {
        name: "forfeiture",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
      {
        name: "rationaleURI",
        type: "string",
        indexed: false,
        internalType: "string",
      },
      {
        name: "rationaleHash",
        type: "bytes32",
        indexed: false,
        internalType: "bytes32",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "TaskAccepted",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "provider",
        type: "address",
        indexed: true,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "TaskCreated",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "client",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "reviewer",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "payment",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "TaskRated",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "provider",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "rating",
        type: "uint8",
        indexed: false,
        internalType: "uint8",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "TaskSettled",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "providerPayout",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
      {
        name: "clientRefund",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
      {
        name: "bondForfeited",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
      {
        name: "settlementReason",
        type: "uint8",
        indexed: false,
        internalType: "enum TrustBond.SettlementReason",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "TaskStateChanged",
    inputs: [
      {
        name: "taskId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "state",
        type: "uint8",
        indexed: false,
        internalType: "enum TrustBond.State",
      },
    ],
    anonymous: false,
  },
  {
    type: "error",
    name: "AlreadyRated",
    inputs: [],
  },
  {
    type: "error",
    name: "AlreadyRegistered",
    inputs: [],
  },
  {
    type: "error",
    name: "DeadlineNotPassed",
    inputs: [],
  },
  {
    type: "error",
    name: "DeadlinePassed",
    inputs: [],
  },
  {
    type: "error",
    name: "InsufficientBond",
    inputs: [],
  },
  {
    type: "error",
    name: "InvalidCommitment",
    inputs: [],
  },
  {
    type: "error",
    name: "InvalidSettlement",
    inputs: [],
  },
  {
    type: "error",
    name: "InvalidState",
    inputs: [],
  },
  {
    type: "error",
    name: "InvalidTask",
    inputs: [],
  },
  {
    type: "error",
    name: "InvalidTerms",
    inputs: [],
  },
  {
    type: "error",
    name: "NotRegistered",
    inputs: [],
  },
  {
    type: "error",
    name: "NothingToWithdraw",
    inputs: [],
  },
  {
    type: "error",
    name: "ReentrancyGuardReentrantCall",
    inputs: [],
  },
  {
    type: "error",
    name: "TransferFailed",
    inputs: [],
  },
  {
    type: "error",
    name: "Unauthorized",
    inputs: [],
  },
] as const;
