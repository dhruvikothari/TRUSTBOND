// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {TrustBond} from "../src/TrustBond.sol";

interface ScriptVm {
    function startBroadcast() external;
    function stopBroadcast() external;
}

/// @notice Deploy on Anvil or Sepolia using the signer supplied to forge; no key is stored here.
contract Deploy {
    ScriptVm private constant vm = ScriptVm(address(uint160(uint256(keccak256("hevm cheat code")))));

    function run() external returns (TrustBond deployed) {
        require(block.chainid == 31337 || block.chainid == 11155111, "Use Anvil or Sepolia test ETH only");
        vm.startBroadcast();
        deployed = new TrustBond();
        vm.stopBroadcast();
    }
}
