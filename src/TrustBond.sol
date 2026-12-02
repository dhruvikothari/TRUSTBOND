// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

/// @title TrustBond
/// @notice Test-ETH escrow and provider bonds. Assigned human reviewers assess disputed work.
/// @dev Reserved bond never exceeds total bond. Settlement credits recipients without sending ETH.
contract TrustBond is ReentrancyGuard {
    enum State {
        Open,
        Accepted,
        Submitted,
        Disputed,
        Settled,
        Expired,
        Cancelled
    }
    enum SettlementReason {
        None,
        ClientApproval,
        ReviewTimeout,
        ReviewerDecision,
        WorkTimeout,
        DisputeTimeout,
        Expiry,
        Cancellation
    }

    struct Provider {
        bool registered;
        string metadataURI;
        bytes32 metadataHash;
        uint256 totalBond;
        uint256 reservedBond;
        uint256 tasksAccepted;
        uint256 tasksCompleted;
        uint256 onTimeCompletions;
        uint256 clientApprovals;
        uint256 disputesWon;
        uint256 disputesLost;
        uint256 disputesSplit;
        uint256 ratingSum;
        uint256 ratingCount;
    }

    struct CreateTaskInput {
        string metadataURI;
        bytes32 metadataHash;
        bytes32 criteriaHash;
        address reviewer;
        uint256 acceptanceDeadline;
        uint256 workDeadline;
        uint256 reviewPeriod;
        uint256 bondRequirement;
        uint256 maxBondForfeiture;
    }

    struct Task {
        address client;
        address provider;
        address reviewer;
        State state;
        SettlementReason settlementReason;
        uint256 payment;
        uint256 acceptanceDeadline;
        uint256 workDeadline;
        uint256 reviewPeriod;
        uint256 bondRequirement;
        uint256 maxBondForfeiture;
        uint256 createdAt;
        uint256 acceptedAt;
        uint256 submittedAt;
        uint256 reviewDeadline;
        uint256 disputeOpenedAt;
        uint256 settledAt;
        string metadataURI;
        bytes32 metadataHash;
        bytes32 criteriaHash;
        string resultURI;
        bytes32 resultHash;
        string evidenceURI;
        bytes32 evidenceHash;
        string rationaleURI;
        bytes32 rationaleHash;
        uint256 providerPayout;
        uint256 clientRefund;
        uint256 bondForfeited;
        uint8 rating;
    }

    error InvalidTask();
    error InvalidState();
    error Unauthorized();
    error InvalidTerms();
    error InvalidCommitment();
    error AlreadyRegistered();
    error NotRegistered();
    error InsufficientBond();
    error DeadlinePassed();
    error DeadlineNotPassed();
    error InvalidSettlement();
    error AlreadyRated();
    error NothingToWithdraw();
    error TransferFailed();

    event ProviderRegistered(address indexed provider, string metadataURI, bytes32 metadataHash);
    event ProviderUpdated(address indexed provider, string metadataURI, bytes32 metadataHash);
    event BondDeposited(address indexed provider, uint256 amount);
    event BondWithdrawn(address indexed provider, uint256 amount);
    event TaskCreated(uint256 indexed taskId, address indexed client, address indexed reviewer, uint256 payment);
    event TaskAccepted(uint256 indexed taskId, address indexed provider);
    event ResultSubmitted(uint256 indexed taskId, string resultURI, bytes32 resultHash);
    event ResultApproved(uint256 indexed taskId, address indexed client);
    event DisputeOpened(uint256 indexed taskId, string evidenceURI, bytes32 evidenceHash);
    event ReviewerDecision(
        uint256 indexed taskId,
        address indexed reviewer,
        uint16 providerBps,
        uint256 forfeiture,
        string rationaleURI,
        bytes32 rationaleHash
    );
    event TaskSettled(
        uint256 indexed taskId,
        uint256 providerPayout,
        uint256 clientRefund,
        uint256 bondForfeited,
        SettlementReason settlementReason
    );
    event TaskStateChanged(uint256 indexed taskId, State state);
    event TaskRated(uint256 indexed taskId, address indexed provider, uint8 rating);
    event CreditsWithdrawn(address indexed account, uint256 amount);

    /// @notice Reviewers have seven days after a dispute opens to issue a decision.
    uint256 public constant DISPUTE_REVIEW_PERIOD = 7 days;
    uint256 public taskCount;
    mapping(address => uint256) public credits;
    mapping(address => Provider) private providers;
    mapping(uint256 => Task) private tasks;
    address[] private providerAddresses;

    /// @notice Register the caller's public metadata commitment once.
    function registerProvider(string calldata metadataURI, bytes32 metadataHash) external {
        if (providers[msg.sender].registered) revert AlreadyRegistered();
        _commitment(metadataURI, metadataHash);
        Provider storage provider = providers[msg.sender];
        provider.registered = true;
        provider.metadataURI = metadataURI;
        provider.metadataHash = metadataHash;
        providerAddresses.push(msg.sender);
        emit ProviderRegistered(msg.sender, metadataURI, metadataHash);
    }

    /// @notice Replace only the caller's profile commitment; existing task terms remain immutable.
    function updateProvider(string calldata metadataURI, bytes32 metadataHash) external {
        Provider storage provider = _provider(msg.sender);
        _commitment(metadataURI, metadataHash);
        provider.metadataURI = metadataURI;
        provider.metadataHash = metadataHash;
        emit ProviderUpdated(msg.sender, metadataURI, metadataHash);
    }

    /// @notice Add positive native test ETH to the caller's registered bond.
    function depositBond() external payable {
        Provider storage provider = _provider(msg.sender);
        if (msg.value == 0) revert InvalidTerms();
        provider.totalBond += msg.value;
        emit BondDeposited(msg.sender, msg.value);
    }

    /// @notice Withdraw only free bond; a failed recipient transfer restores accounting.
    function withdrawBond(uint256 amount) external nonReentrant {
        Provider storage provider = _provider(msg.sender);
        if (amount == 0) revert NothingToWithdraw();
        if (amount > provider.totalBond - provider.reservedBond) revert InsufficientBond();
        provider.totalBond -= amount;
        emit BondWithdrawn(msg.sender, amount);
        _send(amount);
    }

    /// @notice Fund immutable terms. The first eligible registered provider can accept.
    function createTask(CreateTaskInput calldata input) external payable returns (uint256 taskId) {
        if (
            msg.value == 0 || input.reviewer == address(0) || input.reviewer == msg.sender
                || input.acceptanceDeadline <= block.timestamp || input.workDeadline <= input.acceptanceDeadline
                || input.reviewPeriod == 0 || input.maxBondForfeiture > input.bondRequirement
                || input.workDeadline > type(uint256).max - DISPUTE_REVIEW_PERIOD
                || input.reviewPeriod > type(uint256).max - DISPUTE_REVIEW_PERIOD - input.workDeadline
        ) revert InvalidTerms();
        _commitment(input.metadataURI, input.metadataHash);
        if (input.criteriaHash == bytes32(0)) revert InvalidCommitment();
        taskId = ++taskCount;
        Task storage task = tasks[taskId];
        task.client = msg.sender;
        task.reviewer = input.reviewer;
        task.payment = msg.value;
        task.acceptanceDeadline = input.acceptanceDeadline;
        task.workDeadline = input.workDeadline;
        task.reviewPeriod = input.reviewPeriod;
        task.bondRequirement = input.bondRequirement;
        task.maxBondForfeiture = input.maxBondForfeiture;
        task.createdAt = block.timestamp;
        task.metadataURI = input.metadataURI;
        task.metadataHash = input.metadataHash;
        task.criteriaHash = input.criteriaHash;
        emit TaskCreated(taskId, msg.sender, input.reviewer, msg.value);
        _state(taskId, task, State.Open);
    }

    /// @notice Accept before or at the acceptance deadline and reserve the agreed bond.
    function acceptTask(uint256 taskId) external {
        Task storage task = _taskIn(taskId, State.Open);
        _before(task.acceptanceDeadline);
        if (msg.sender == task.client || msg.sender == task.reviewer) revert Unauthorized();
        Provider storage provider = _provider(msg.sender);
        if (provider.totalBond - provider.reservedBond < task.bondRequirement) revert InsufficientBond();
        provider.reservedBond += task.bondRequirement;
        provider.tasksAccepted++;
        task.provider = msg.sender;
        task.acceptedAt = block.timestamp;
        emit TaskAccepted(taskId, msg.sender);
        _state(taskId, task, State.Accepted);
    }

    /// @notice Submit one result commitment on time; review starts at actual submission.
    function submitResult(uint256 taskId, string calldata resultURI, bytes32 resultHash) external {
        Task storage task = _taskIn(taskId, State.Accepted);
        _only(task.provider);
        _before(task.workDeadline);
        _commitment(resultURI, resultHash);
        task.resultURI = resultURI;
        task.resultHash = resultHash;
        task.submittedAt = block.timestamp;
        task.reviewDeadline = block.timestamp + task.reviewPeriod;
        emit ResultSubmitted(taskId, resultURI, resultHash);
        _state(taskId, task, State.Submitted);
    }

    /// @notice The client can approve through the review deadline, crediting the full payment.
    function approveResult(uint256 taskId) external {
        Task storage task = _taskIn(taskId, State.Submitted);
        _only(task.client);
        _before(task.reviewDeadline);
        providers[task.provider].clientApprovals++;
        emit ResultApproved(taskId, msg.sender);
        _settle(taskId, task, task.payment, 0, SettlementReason.ClientApproval, State.Settled);
    }

    /// @notice Open one dispute during review, preserving its evidence commitment.
    function openDispute(uint256 taskId, string calldata evidenceURI, bytes32 evidenceHash) external {
        Task storage task = _taskIn(taskId, State.Submitted);
        _only(task.client);
        _before(task.reviewDeadline);
        _commitment(evidenceURI, evidenceHash);
        task.evidenceURI = evidenceURI;
        task.evidenceHash = evidenceHash;
        task.disputeOpenedAt = block.timestamp;
        emit DisputeOpened(taskId, evidenceURI, evidenceHash);
        _state(taskId, task, State.Disputed);
    }

    /// @notice Assigned reviewer chooses a payment split and separately capped bond forfeiture to the client.
    function resolveDispute(
        uint256 taskId,
        uint16 providerBps,
        uint256 forfeiture,
        string calldata rationaleURI,
        bytes32 rationaleHash
    ) external {
        Task storage task = _taskIn(taskId, State.Disputed);
        _only(task.reviewer);
        _before(task.disputeOpenedAt + DISPUTE_REVIEW_PERIOD);
        if (providerBps > 10_000 || forfeiture > task.maxBondForfeiture) revert InvalidSettlement();
        _commitment(rationaleURI, rationaleHash);
        task.rationaleURI = rationaleURI;
        task.rationaleHash = rationaleHash;
        Provider storage provider = providers[task.provider];
        if (providerBps == 10_000) provider.disputesWon++;
        else if (providerBps == 0) provider.disputesLost++;
        else provider.disputesSplit++;
        emit ReviewerDecision(taskId, msg.sender, providerBps, forfeiture, rationaleURI, rationaleHash);
        _settle(
            taskId,
            task,
            Math.mulDiv(task.payment, providerBps, 10_000),
            forfeiture,
            SettlementReason.ReviewerDecision,
            State.Settled
        );
    }

    /// @notice Client can cancel only unaccepted work through its acceptance deadline.
    function cancelTask(uint256 taskId) external {
        Task storage task = _taskIn(taskId, State.Open);
        _only(task.client);
        _before(task.acceptanceDeadline);
        _settle(taskId, task, 0, 0, SettlementReason.Cancellation, State.Cancelled);
    }

    /// @notice Anyone can finalize an unaccepted task strictly after its acceptance deadline.
    function expireTask(uint256 taskId) external {
        Task storage task = _taskIn(taskId, State.Open);
        _after(task.acceptanceDeadline);
        _settle(taskId, task, 0, 0, SettlementReason.Expiry, State.Expired);
    }

    /// @notice Missed delivery refunds payment and forfeits exactly the pre-agreed maximum to the client.
    function claimWorkTimeout(uint256 taskId) external {
        Task storage task = _taskIn(taskId, State.Accepted);
        _after(task.workDeadline);
        _settle(taskId, task, 0, task.maxBondForfeiture, SettlementReason.WorkTimeout, State.Settled);
    }

    /// @notice Unchallenged submitted work pays the provider strictly after review ends.
    function claimReviewTimeout(uint256 taskId) external {
        Task storage task = _taskIn(taskId, State.Submitted);
        _after(task.reviewDeadline);
        _settle(taskId, task, task.payment, 0, SettlementReason.ReviewTimeout, State.Settled);
    }

    /// @notice An absent reviewer triggers a client refund and full bond release after seven days.
    function claimDisputeTimeout(uint256 taskId) external {
        Task storage task = _taskIn(taskId, State.Disputed);
        _after(task.disputeOpenedAt + DISPUTE_REVIEW_PERIOD);
        _settle(taskId, task, 0, 0, SettlementReason.DisputeTimeout, State.Settled);
    }

    /// @notice A settled task's client can add one immutable integer rating from one to five.
    function rateTask(uint256 taskId, uint8 rating) external {
        Task storage task = _taskIn(taskId, State.Settled);
        _only(task.client);
        if (task.rating != 0) revert AlreadyRated();
        if (rating == 0 || rating > 5) revert InvalidTerms();
        task.rating = rating;
        providers[task.provider].ratingSum += rating;
        providers[task.provider].ratingCount++;
        emit TaskRated(taskId, task.provider, rating);
    }

    /// @notice Withdraw all caller credits once; failure restores the credit atomically.
    function withdrawCredits() external nonReentrant {
        uint256 amount = credits[msg.sender];
        if (amount == 0) revert NothingToWithdraw();
        credits[msg.sender] = 0;
        emit CreditsWithdrawn(msg.sender, amount);
        _send(amount);
    }

    /// @notice Return a provider's bond and raw reputation counters, or an unregistered record.
    function getProvider(address provider) external view returns (Provider memory) {
        return providers[provider];
    }

    /// @notice Return one existing task; IDs start at one.
    function getTask(uint256 taskId) external view returns (Task memory) {
        return _task(taskId);
    }

    /// @notice Return bond that is not reserved for active work.
    function availableBond(address provider) external view returns (uint256) {
        return providers[provider].totalBond - providers[provider].reservedBond;
    }

    /// @notice Return the number of unique registered providers.
    function providerCount() external view returns (uint256) {
        return providerAddresses.length;
    }

    /// @notice Return a registered address at a zero-based enumeration index.
    function providerAt(uint256 index) external view returns (address) {
        return providerAddresses[index];
    }

    function _provider(address account) private view returns (Provider storage provider) {
        provider = providers[account];
        if (!provider.registered) revert NotRegistered();
    }

    function _task(uint256 taskId) private view returns (Task storage task) {
        if (taskId == 0 || taskId > taskCount) revert InvalidTask();
        task = tasks[taskId];
    }

    function _taskIn(uint256 taskId, State state) private view returns (Task storage task) {
        task = _task(taskId);
        if (task.state != state) revert InvalidState();
    }

    function _commitment(string calldata uri, bytes32 contentHash) private pure {
        if (bytes(uri).length == 0 || contentHash == bytes32(0)) revert InvalidCommitment();
    }

    function _only(address actor) private view {
        if (msg.sender != actor) revert Unauthorized();
    }

    function _before(uint256 deadline) private view {
        if (block.timestamp > deadline) revert DeadlinePassed();
    }

    function _after(uint256 deadline) private view {
        if (block.timestamp <= deadline) revert DeadlineNotPassed();
    }

    function _state(uint256 taskId, Task storage task, State state) private {
        task.state = state;
        emit TaskStateChanged(taskId, state);
    }

    function _settle(
        uint256 taskId,
        Task storage task,
        uint256 payout,
        uint256 forfeiture,
        SettlementReason reason,
        State state
    ) private {
        task.providerPayout = payout;
        task.clientRefund = task.payment - payout;
        task.bondForfeited = forfeiture;
        task.settlementReason = reason;
        task.settledAt = block.timestamp;
        if (task.provider != address(0)) {
            Provider storage provider = providers[task.provider];
            provider.reservedBond -= task.bondRequirement;
            provider.totalBond -= forfeiture;
            provider.tasksCompleted++;
            if (task.submittedAt != 0) provider.onTimeCompletions++;
            credits[task.provider] += payout;
        }
        credits[task.client] += task.clientRefund + forfeiture;
        _state(taskId, task, state);
        emit TaskSettled(taskId, payout, task.clientRefund, forfeiture, reason);
    }

    function _send(uint256 amount) private {
        (bool success,) = payable(msg.sender).call{value: amount}("");
        if (!success) revert TransferFailed();
    }
}
