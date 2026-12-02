// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {TrustBond} from "../src/TrustBond.sol";

interface Vm {
    struct Log {
        bytes32[] topics;
        bytes data;
        address emitter;
    }

    function prank(address) external;
    function deal(address, uint256) external;
    function warp(uint256) external;
    function getBlockTimestamp() external view returns (uint256);
    function expectRevert(bytes4) external;
    function expectRevert() external;
    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
}

contract TrustBondTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    TrustBond internal bond;
    address internal constant CLIENT = address(0xC1);
    address internal constant PROVIDER = address(0xA1);
    address internal constant REVIEWER = address(0xB1);
    address internal constant OTHER = address(0xD1);
    bytes32 internal constant HASH = keccak256("document");

    function setUp() public {
        vm.warp(1_000_000);
        bond = new TrustBond();
        vm.deal(CLIENT, 100 ether);
        vm.deal(PROVIDER, 100 ether);
        vm.deal(OTHER, 100 ether);
        vm.prank(PROVIDER);
        bond.registerProvider("local://profile", HASH);
        vm.prank(PROVIDER);
        bond.depositBond{value: 10 ether}();
    }

    function input() internal view returns (TrustBond.CreateTaskInput memory) {
        return TrustBond.CreateTaskInput(
            "local://task",
            HASH,
            HASH,
            REVIEWER,
            vm.getBlockTimestamp() + 100,
            vm.getBlockTimestamp() + 200,
            50,
            2 ether,
            1 ether
        );
    }

    function create() internal returns (uint256 id) {
        TrustBond.CreateTaskInput memory terms = input();
        vm.prank(CLIENT);
        id = bond.createTask{value: 1 ether + 1}(terms);
    }

    function accept(uint256 id) internal {
        vm.prank(PROVIDER);
        bond.acceptTask(id);
    }

    function submit(uint256 id) internal {
        vm.prank(PROVIDER);
        bond.submitResult(id, "local://result", HASH);
    }

    function dispute(uint256 id) internal {
        vm.prank(CLIENT);
        bond.openDispute(id, "local://evidence", HASH);
    }

    function eq(uint256 a, uint256 b) internal pure {
        require(a == b, "Unexpected uint256 value");
    }

    function eq(address a, address b) internal pure {
        require(a == b, "Unexpected address");
    }

    function taskEvent(Vm.Log memory entry, string memory signature, uint256 id, bytes memory data) internal view {
        eq(entry.emitter, address(bond));
        require(entry.topics[0] == keccak256(bytes(signature)), "Unexpected event signature or sequence");
        require(entry.topics[1] == bytes32(id), "Unexpected indexed task ID");
        require(keccak256(entry.data) == keccak256(data), "Unexpected event data");
    }

    function stateEvent(Vm.Log memory entry, uint256 id, TrustBond.State state) internal view {
        eq(entry.topics.length, 2);
        taskEvent(entry, "TaskStateChanged(uint256,uint8)", id, abi.encode(state));
    }

    function testDisputeLifecycleEmitsOrderedTypedEventsWithExactSettlement() public {
        create();
        vm.recordLogs();
        uint256 id = create();
        accept(id);
        submit(id);
        dispute(id);
        vm.prank(REVIEWER);
        bond.resolveDispute(id, 3333, 0.4 ether, "local://rationale", HASH);

        Vm.Log[] memory entries = vm.getRecordedLogs();
        eq(id, 2);
        eq(entries.length, 11);
        taskEvent(entries[0], "TaskCreated(uint256,address,address,uint256)", id, abi.encode(1 ether + 1));
        eq(entries[0].topics.length, 4);
        require(entries[0].topics[2] == bytes32(uint256(uint160(CLIENT))), "Unexpected indexed client");
        require(entries[0].topics[3] == bytes32(uint256(uint160(REVIEWER))), "Unexpected indexed reviewer");
        stateEvent(entries[1], id, TrustBond.State.Open);
        taskEvent(entries[2], "TaskAccepted(uint256,address)", id, "");
        eq(entries[2].topics.length, 3);
        require(entries[2].topics[2] == bytes32(uint256(uint160(PROVIDER))), "Unexpected indexed provider");
        stateEvent(entries[3], id, TrustBond.State.Accepted);
        taskEvent(entries[4], "ResultSubmitted(uint256,string,bytes32)", id, abi.encode("local://result", HASH));
        eq(entries[4].topics.length, 2);
        stateEvent(entries[5], id, TrustBond.State.Submitted);
        taskEvent(entries[6], "DisputeOpened(uint256,string,bytes32)", id, abi.encode("local://evidence", HASH));
        eq(entries[6].topics.length, 2);
        stateEvent(entries[7], id, TrustBond.State.Disputed);
        taskEvent(
            entries[8],
            "ReviewerDecision(uint256,address,uint16,uint256,string,bytes32)",
            id,
            abi.encode(uint16(3333), uint256(0.4 ether), "local://rationale", HASH)
        );
        eq(entries[8].topics.length, 3);
        require(entries[8].topics[2] == bytes32(uint256(uint160(REVIEWER))), "Unexpected decision reviewer");
        stateEvent(entries[9], id, TrustBond.State.Settled);
        taskEvent(
            entries[10],
            "TaskSettled(uint256,uint256,uint256,uint256,uint8)",
            id,
            abi.encode(
                uint256(333300000000000000),
                uint256(666700000000000001),
                uint256(0.4 ether),
                TrustBond.SettlementReason.ReviewerDecision
            )
        );
        eq(entries[10].topics.length, 2);
    }

    function testExpiryEmitsTerminalStateThenExactRefundSettlement() public {
        uint256 id = create();
        vm.warp(bond.getTask(id).acceptanceDeadline + 1);
        vm.recordLogs();
        bond.expireTask(id);

        Vm.Log[] memory entries = vm.getRecordedLogs();
        eq(entries.length, 2);
        stateEvent(entries[0], id, TrustBond.State.Expired);
        taskEvent(
            entries[1],
            "TaskSettled(uint256,uint256,uint256,uint256,uint8)",
            id,
            abi.encode(uint256(0), uint256(1 ether + 1), uint256(0), TrustBond.SettlementReason.Expiry)
        );
        eq(entries[1].topics.length, 2);
    }

    function testRegistrationAndUpdate() public {
        eq(bond.providerCount(), 1);
        eq(bond.providerAt(0), PROVIDER);
        require(bond.getProvider(PROVIDER).registered, "Provider not registered");
        vm.prank(PROVIDER);
        bond.updateProvider("local://updated", keccak256("updated"));
        require(bond.getProvider(PROVIDER).metadataHash == keccak256("updated"), "Profile was not updated");
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.AlreadyRegistered.selector);
        bond.registerProvider("local://profile", HASH);
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.NotRegistered.selector);
        bond.updateProvider("local://profile", HASH);
    }

    function testRegistrationRequiresCommitments() public {
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.InvalidCommitment.selector);
        bond.registerProvider("", HASH);
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.InvalidCommitment.selector);
        bond.registerProvider("local://profile", bytes32(0));
    }

    function testBondDepositAndWithdrawal() public {
        eq(bond.availableBond(PROVIDER), 10 ether);
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.NotRegistered.selector);
        bond.depositBond{value: 1 ether}();
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.InvalidTerms.selector);
        bond.depositBond();
        vm.prank(PROVIDER);
        bond.withdrawBond(3 ether);
        eq(bond.getProvider(PROVIDER).totalBond, 7 ether);
        eq(PROVIDER.balance, 93 ether);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.NothingToWithdraw.selector);
        bond.withdrawBond(0);
    }

    function testCreationStoresTermsAndEscrow() public {
        uint256 id = create();
        TrustBond.Task memory task = bond.getTask(id);
        eq(id, 1);
        eq(bond.taskCount(), 1);
        eq(task.client, CLIENT);
        eq(task.reviewer, REVIEWER);
        eq(task.payment, 1 ether + 1);
        eq(task.bondRequirement, 2 ether);
        eq(uint256(task.state), 0);
        eq(address(bond).balance, 11 ether + 1);
        require(task.criteriaHash == HASH && task.metadataHash == HASH, "Commitments differ");
        vm.expectRevert(TrustBond.InvalidTask.selector);
        bond.getTask(0);
        vm.expectRevert(TrustBond.InvalidTask.selector);
        bond.getTask(2);
    }

    function invalidCreation(TrustBond.CreateTaskInput memory terms, uint256 value, bytes4 errorSelector) internal {
        vm.prank(CLIENT);
        vm.expectRevert(errorSelector);
        bond.createTask{value: value}(terms);
    }

    function testCreationValidation() public {
        TrustBond.CreateTaskInput memory terms = input();
        invalidCreation(terms, 0, TrustBond.InvalidTerms.selector);
        terms.reviewer = address(0);
        invalidCreation(terms, 1, TrustBond.InvalidTerms.selector);
        terms.reviewer = CLIENT;
        invalidCreation(terms, 1, TrustBond.InvalidTerms.selector);
        terms = input();
        terms.acceptanceDeadline = vm.getBlockTimestamp();
        invalidCreation(terms, 1, TrustBond.InvalidTerms.selector);
        terms = input();
        terms.workDeadline = terms.acceptanceDeadline;
        invalidCreation(terms, 1, TrustBond.InvalidTerms.selector);
        terms = input();
        terms.reviewPeriod = 0;
        invalidCreation(terms, 1, TrustBond.InvalidTerms.selector);
        terms = input();
        terms.maxBondForfeiture = 3 ether;
        invalidCreation(terms, 1, TrustBond.InvalidTerms.selector);
        terms = input();
        terms.reviewPeriod = type(uint256).max;
        invalidCreation(terms, 1, TrustBond.InvalidTerms.selector);
        terms = input();
        terms.metadataURI = "";
        invalidCreation(terms, 1, TrustBond.InvalidCommitment.selector);
        terms = input();
        terms.criteriaHash = 0;
        invalidCreation(terms, 1, TrustBond.InvalidCommitment.selector);
    }

    function testAcceptanceReservesOnlyAvailableBond() public {
        uint256 id = create();
        accept(id);
        eq(bond.availableBond(PROVIDER), 8 ether);
        eq(bond.getProvider(PROVIDER).reservedBond, 2 ether);
        eq(bond.getProvider(PROVIDER).tasksAccepted, 1);
        eq(bond.getTask(id).provider, PROVIDER);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.InsufficientBond.selector);
        bond.withdrawBond(8 ether + 1);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.acceptTask(id);
    }

    function testAcceptanceRoleAndBondRestrictions() public {
        uint256 id = create();
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.NotRegistered.selector);
        bond.acceptTask(id);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.Unauthorized.selector);
        bond.acceptTask(id);
        vm.prank(REVIEWER);
        vm.expectRevert(TrustBond.Unauthorized.selector);
        bond.acceptTask(id);
        vm.prank(OTHER);
        bond.registerProvider("local://other", HASH);
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.InsufficientBond.selector);
        bond.acceptTask(id);
    }

    function testAcceptanceDeadlineBoundary() public {
        uint256 id = create();
        uint256 second = create();
        vm.warp(bond.getTask(id).acceptanceDeadline);
        accept(id);
        vm.warp(vm.getBlockTimestamp() + 1);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.DeadlinePassed.selector);
        bond.acceptTask(second);
    }

    function testSubmissionPermissionsAndDeadline() public {
        uint256 id = create();
        accept(id);
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.Unauthorized.selector);
        bond.submitResult(id, "local://result", HASH);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.InvalidCommitment.selector);
        bond.submitResult(id, "", HASH);
        uint256 second = create();
        accept(second);
        vm.warp(bond.getTask(id).workDeadline);
        submit(id);
        eq(bond.getTask(id).reviewDeadline, vm.getBlockTimestamp() + 50);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.submitResult(id, "local://result", HASH);
        vm.warp(vm.getBlockTimestamp() + 1);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.DeadlinePassed.selector);
        bond.submitResult(second, "local://result", HASH);
    }

    function testApprovalAndCreditWithdrawal() public {
        uint256 id = create();
        accept(id);
        submit(id);
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.Unauthorized.selector);
        bond.approveResult(id);
        vm.warp(bond.getTask(id).reviewDeadline);
        vm.prank(CLIENT);
        bond.approveResult(id);
        eq(bond.credits(PROVIDER), 1 ether + 1);
        eq(bond.availableBond(PROVIDER), 10 ether);
        eq(bond.getProvider(PROVIDER).clientApprovals, 1);
        eq(bond.getProvider(PROVIDER).tasksCompleted, 1);
        eq(bond.getProvider(PROVIDER).onTimeCompletions, 1);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.approveResult(id);
        uint256 beforeBalance = PROVIDER.balance;
        vm.prank(PROVIDER);
        bond.withdrawCredits();
        eq(PROVIDER.balance - beforeBalance, 1 ether + 1);
        eq(bond.credits(PROVIDER), 0);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.NothingToWithdraw.selector);
        bond.withdrawCredits();
    }

    function testDisputePermissionsAndTiming() public {
        uint256 id = create();
        accept(id);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.openDispute(id, "local://evidence", HASH);
        submit(id);
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.Unauthorized.selector);
        bond.openDispute(id, "local://evidence", HASH);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidCommitment.selector);
        bond.openDispute(id, "", HASH);
        vm.warp(bond.getTask(id).reviewDeadline);
        dispute(id);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.openDispute(id, "local://again", HASH);
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.Unauthorized.selector);
        bond.resolveDispute(id, 5000, 0, "local://rationale", HASH);
        vm.prank(REVIEWER);
        vm.expectRevert(TrustBond.InvalidSettlement.selector);
        bond.resolveDispute(id, 10001, 0, "local://rationale", HASH);
        vm.prank(REVIEWER);
        vm.expectRevert(TrustBond.InvalidSettlement.selector);
        bond.resolveDispute(id, 5000, 1 ether + 1, "local://rationale", HASH);
        vm.prank(REVIEWER);
        vm.expectRevert(TrustBond.InvalidCommitment.selector);
        bond.resolveDispute(id, 5000, 0, "", HASH);
    }

    function testFuzzSettlementConservesWei(uint16 share, uint96 forfeitureSeed) public {
        uint16 bps = uint16(uint256(share) % 10001);
        uint256 forfeiture = uint256(forfeitureSeed) % (1 ether + 1);
        uint256 id = create();
        accept(id);
        submit(id);
        dispute(id);
        vm.prank(REVIEWER);
        bond.resolveDispute(id, bps, forfeiture, "local://rationale", HASH);
        TrustBond.Task memory task = bond.getTask(id);
        eq(task.providerPayout, task.payment * bps / 10000);
        eq(task.providerPayout + task.clientRefund, task.payment);
        eq(bond.credits(PROVIDER), task.providerPayout);
        eq(bond.credits(CLIENT), task.clientRefund + forfeiture);
        eq(bond.getProvider(PROVIDER).totalBond, 10 ether - forfeiture);
        eq(bond.getProvider(PROVIDER).reservedBond, 0);
        eq(address(bond).balance, bond.getProvider(PROVIDER).totalBond + bond.credits(CLIENT) + bond.credits(PROVIDER));
        TrustBond.Provider memory provider = bond.getProvider(PROVIDER);
        eq(provider.disputesWon, bps == 10000 ? 1 : 0);
        eq(provider.disputesLost, bps == 0 ? 1 : 0);
        eq(provider.disputesSplit, bps > 0 && bps < 10000 ? 1 : 0);
        vm.prank(REVIEWER);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.resolveDispute(id, bps, 0, "local://rationale", HASH);
    }

    function testSettlementBoundarySharesAndIndependentForfeiture() public {
        uint16[5] memory shares = [uint16(0), 1, 5000, 9999, 10000];
        for (uint256 i; i < shares.length; i++) {
            uint256 id = create();
            accept(id);
            submit(id);
            dispute(id);
            vm.prank(REVIEWER);
            bond.resolveDispute(id, shares[i], 1 ether, "local://rationale", HASH);
            TrustBond.Task memory task = bond.getTask(id);
            eq(task.providerPayout, task.payment * shares[i] / 10000);
            eq(task.providerPayout + task.clientRefund, task.payment);
            eq(task.bondForfeited, 1 ether);
        }
        eq(bond.getProvider(PROVIDER).disputesLost, 1);
        eq(bond.getProvider(PROVIDER).disputesWon, 1);
        eq(bond.getProvider(PROVIDER).disputesSplit, 3);
        eq(bond.getProvider(PROVIDER).totalBond, 5 ether);
    }

    function testOverflowBoundsAndAdditionalInvalidCommitments() public {
        TrustBond.CreateTaskInput memory terms = input();
        terms.workDeadline = type(uint256).max;
        invalidCreation(terms, 1, TrustBond.InvalidTerms.selector);
        terms = input();
        terms.metadataHash = 0;
        invalidCreation(terms, 1, TrustBond.InvalidCommitment.selector);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.InvalidCommitment.selector);
        bond.updateProvider("", HASH);
        uint256 id = create();
        accept(id);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.InvalidCommitment.selector);
        bond.submitResult(id, "local://result", 0);
        submit(id);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidCommitment.selector);
        bond.openDispute(id, "local://evidence", 0);
        dispute(id);
        vm.prank(REVIEWER);
        vm.expectRevert(TrustBond.InvalidCommitment.selector);
        bond.resolveDispute(id, 0, 0, "local://rationale", 0);
    }

    function testReviewTimeoutAndLateClientActions() public {
        uint256 id = create();
        accept(id);
        submit(id);
        vm.warp(bond.getTask(id).reviewDeadline);
        vm.expectRevert(TrustBond.DeadlineNotPassed.selector);
        bond.claimReviewTimeout(id);
        vm.warp(vm.getBlockTimestamp() + 1);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.DeadlinePassed.selector);
        bond.approveResult(id);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.DeadlinePassed.selector);
        bond.openDispute(id, "local://evidence", HASH);
        bond.claimReviewTimeout(id);
        eq(bond.credits(PROVIDER), 1 ether + 1);
        eq(bond.getProvider(PROVIDER).clientApprovals, 0);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.claimReviewTimeout(id);
    }

    function testWorkTimeoutForfeitsOnlyAgreedCap() public {
        uint256 id = create();
        accept(id);
        vm.warp(bond.getTask(id).workDeadline);
        vm.expectRevert(TrustBond.DeadlineNotPassed.selector);
        bond.claimWorkTimeout(id);
        vm.warp(vm.getBlockTimestamp() + 1);
        bond.claimWorkTimeout(id);
        eq(bond.credits(CLIENT), 2 ether + 1);
        eq(bond.getProvider(PROVIDER).totalBond, 9 ether);
        eq(bond.getProvider(PROVIDER).reservedBond, 0);
        eq(bond.getProvider(PROVIDER).tasksCompleted, 1);
        eq(bond.getProvider(PROVIDER).onTimeCompletions, 0);
        eq(uint256(bond.getTask(id).settlementReason), uint256(TrustBond.SettlementReason.WorkTimeout));
    }

    function testDisputeTimeoutReleasesBondWithoutRuling() public {
        uint256 id = create();
        accept(id);
        submit(id);
        dispute(id);
        vm.warp(bond.getTask(id).disputeOpenedAt + bond.DISPUTE_REVIEW_PERIOD());
        vm.expectRevert(TrustBond.DeadlineNotPassed.selector);
        bond.claimDisputeTimeout(id);
        vm.warp(vm.getBlockTimestamp() + 1);
        vm.prank(REVIEWER);
        vm.expectRevert(TrustBond.DeadlinePassed.selector);
        bond.resolveDispute(id, 5000, 0, "local://rationale", HASH);
        bond.claimDisputeTimeout(id);
        eq(bond.credits(CLIENT), 1 ether + 1);
        eq(bond.availableBond(PROVIDER), 10 ether);
        eq(bond.getProvider(PROVIDER).disputesLost, 0);
        eq(bond.getProvider(PROVIDER).onTimeCompletions, 1);
    }

    function testReviewerCanResolveAtExactDeadline() public {
        uint256 id = create();
        accept(id);
        submit(id);
        dispute(id);
        vm.warp(bond.getTask(id).disputeOpenedAt + bond.DISPUTE_REVIEW_PERIOD());
        vm.prank(REVIEWER);
        bond.resolveDispute(id, 10000, 0, "local://rationale", HASH);
        eq(bond.getProvider(PROVIDER).disputesWon, 1);
    }

    function testCancellationAndExpiry() public {
        uint256 id = create();
        uint256 second = create();
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.Unauthorized.selector);
        bond.cancelTask(id);
        vm.warp(bond.getTask(id).acceptanceDeadline);
        vm.expectRevert(TrustBond.DeadlineNotPassed.selector);
        bond.expireTask(id);
        vm.prank(CLIENT);
        bond.cancelTask(id);
        eq(uint256(bond.getTask(id).state), uint256(TrustBond.State.Cancelled));
        vm.warp(vm.getBlockTimestamp() + 1);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.DeadlinePassed.selector);
        bond.cancelTask(second);
        bond.expireTask(second);
        eq(uint256(bond.getTask(second).state), uint256(TrustBond.State.Expired));
        eq(bond.credits(CLIENT), 2 ether + 2);
        eq(bond.getProvider(PROVIDER).tasksCompleted, 0);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.expireTask(second);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.cancelTask(id);
    }

    function testRatingRequiresClientSettledTaskAndOneValidValue() public {
        uint256 id = create();
        accept(id);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.rateTask(id, 5);
        submit(id);
        vm.prank(CLIENT);
        bond.approveResult(id);
        vm.prank(OTHER);
        vm.expectRevert(TrustBond.Unauthorized.selector);
        bond.rateTask(id, 5);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidTerms.selector);
        bond.rateTask(id, 0);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidTerms.selector);
        bond.rateTask(id, 6);
        vm.prank(CLIENT);
        bond.rateTask(id, 4);
        eq(bond.getProvider(PROVIDER).ratingSum, 4);
        eq(bond.getProvider(PROVIDER).ratingCount, 1);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.AlreadyRated.selector);
        bond.rateTask(id, 2);
    }

    function testMultipleTasksKeepReservationsAndLiabilitiesSeparate() public {
        uint256 first = create();
        uint256 second = create();
        accept(first);
        accept(second);
        eq(bond.getProvider(PROVIDER).reservedBond, 4 ether);
        submit(first);
        vm.prank(CLIENT);
        bond.approveResult(first);
        eq(bond.getProvider(PROVIDER).reservedBond, 2 ether);
        eq(address(bond).balance, 10 ether + bond.credits(PROVIDER) + bond.getTask(second).payment);
        vm.warp(bond.getTask(second).workDeadline + 1);
        bond.claimWorkTimeout(second);
        eq(bond.getProvider(PROVIDER).reservedBond, 0);
        eq(address(bond).balance, bond.getProvider(PROVIDER).totalBond + bond.credits(PROVIDER) + bond.credits(CLIENT));
        vm.prank(CLIENT);
        bond.withdrawCredits();
        vm.prank(PROVIDER);
        bond.withdrawCredits();
        vm.prank(PROVIDER);
        bond.withdrawBond(9 ether);
        eq(address(bond).balance, 0);
    }

    function testMultipleProvidersDoNotShareBondOrCredits() public {
        vm.prank(OTHER);
        bond.registerProvider("local://other", HASH);
        vm.prank(OTHER);
        bond.depositBond{value: 3 ether}();
        uint256 first = create();
        uint256 second = create();
        accept(first);
        vm.prank(OTHER);
        bond.acceptTask(second);
        eq(bond.getProvider(PROVIDER).reservedBond, 2 ether);
        eq(bond.getProvider(OTHER).reservedBond, 2 ether);
        submit(first);
        vm.prank(CLIENT);
        bond.approveResult(first);
        vm.warp(bond.getTask(second).workDeadline + 1);
        bond.claimWorkTimeout(second);
        eq(bond.getProvider(PROVIDER).totalBond, 10 ether);
        eq(bond.getProvider(OTHER).totalBond, 2 ether);
        eq(bond.credits(PROVIDER), 1 ether + 1);
        eq(bond.credits(OTHER), 0);
        eq(address(bond).balance, 12 ether + bond.credits(CLIENT) + bond.credits(PROVIDER));
    }

    function testInvalidStatesAndIdsRejectAllLifecycleBypasses() public {
        vm.expectRevert(TrustBond.InvalidTask.selector);
        bond.acceptTask(0);
        vm.expectRevert(TrustBond.InvalidTask.selector);
        bond.claimReviewTimeout(1);
        uint256 id = create();
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.claimWorkTimeout(id);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.claimReviewTimeout(id);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.claimDisputeTimeout(id);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.approveResult(id);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.submitResult(id, "local://result", HASH);
        vm.prank(REVIEWER);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.resolveDispute(id, 5000, 0, "local://rationale", HASH);
        accept(id);
        vm.prank(CLIENT);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.cancelTask(id);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.expireTask(id);
        vm.warp(bond.getTask(id).workDeadline + 1);
        bond.claimWorkTimeout(id);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.claimWorkTimeout(id);
        vm.prank(PROVIDER);
        vm.expectRevert(TrustBond.InvalidState.selector);
        bond.submitResult(id, "local://result", HASH);
    }

    function testZeroBondTaskIsValid() public {
        TrustBond.CreateTaskInput memory terms = input();
        terms.bondRequirement = 0;
        terms.maxBondForfeiture = 0;
        vm.prank(CLIENT);
        uint256 id = bond.createTask{value: 1}(terms);
        accept(id);
        submit(id);
        vm.prank(CLIENT);
        bond.approveResult(id);
        eq(bond.getProvider(PROVIDER).totalBond, 10 ether);
    }

    function testRevertingAndReentrantRecipientsPreserveAccounting() public {
        WithdrawalActor actor = new WithdrawalActor(bond);
        vm.deal(address(actor), 3 ether);
        actor.registerAndDeposit();
        uint256 id = create();
        actor.acceptAndSubmit(id);
        vm.prank(CLIENT);
        bond.approveResult(id);
        actor.setMode(1);
        vm.expectRevert(TrustBond.TransferFailed.selector);
        actor.withdrawCredit();
        eq(bond.credits(address(actor)), 1 ether + 1);
        vm.expectRevert(TrustBond.TransferFailed.selector);
        actor.withdrawBond();
        eq(bond.getProvider(address(actor)).totalBond, 2 ether);
        actor.setMode(2);
        actor.withdrawCredit();
        eq(bond.credits(address(actor)), 0);
        require(actor.reentryBlocked(), "Credit reentry was not blocked");
        actor.setMode(3);
        actor.withdrawBond();
        eq(bond.getProvider(address(actor)).totalBond, 0);
        require(actor.reentryBlocked(), "Bond reentry was not blocked");
    }
}

contract WithdrawalActor {
    TrustBond immutable bond;
    uint256 public mode;
    bool public reentryBlocked;

    constructor(TrustBond contract_) {
        bond = contract_;
    }

    function registerAndDeposit() external {
        bond.registerProvider("local://actor", keccak256("actor"));
        bond.depositBond{value: 2 ether}();
    }

    function acceptAndSubmit(uint256 id) external {
        bond.acceptTask(id);
        bond.submitResult(id, "local://result", keccak256("result"));
    }

    function setMode(uint256 value) external {
        mode = value;
        reentryBlocked = false;
    }

    function withdrawCredit() external {
        bond.withdrawCredits();
    }

    function withdrawBond() external {
        bond.withdrawBond(2 ether);
    }

    receive() external payable {
        require(mode != 1, "Recipient refuses ETH");
        if (mode == 2) {
            (bool ok,) = address(bond).call(abi.encodeCall(bond.withdrawCredits, ()));
            reentryBlocked = !ok;
        } else if (mode == 3) {
            (bool ok,) = address(bond).call(abi.encodeCall(bond.withdrawBond, (1)));
            reentryBlocked = !ok;
        }
    }
}
