import { expect, type Page } from "@playwright/test";
export async function installAnvilWallet(page: Page) {
  await page.addInitScript(() => {
    let selected = Number(sessionStorage.getItem("trustbond-test-wallet") ?? 0);
    let chain = sessionStorage.getItem("trustbond-test-chain") ?? "0x7a69";
    const listeners: Record<string, Array<(value: unknown) => void>> = {};
    const emit = (name: string, value: unknown) => {
      for (const listener of listeners[name] ?? []) listener(value);
    };
    const rpc = async (method: string, params: unknown[] = []) => {
      const response = await fetch("http://127.0.0.1:8545", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method,
          params,
        }),
      });
      const payload = await response.json();
      if (payload.error)
        throw Object.assign(new Error(payload.error.message), payload.error);
      return payload.result;
    };
    const wallet = {
      isMetaMask: true,
      request: async ({
        method,
        params = [],
      }: {
        method: string;
        params?: unknown[];
      }) => {
        if (method === "eth_accounts" || method === "eth_requestAccounts")
          return [(await rpc("eth_accounts"))[selected]];
        if (method === "eth_chainId") return chain;
        if (method === "wallet_switchEthereumChain") {
          chain = (params[0] as { chainId: string }).chainId;
          sessionStorage.setItem("trustbond-test-chain", chain);
          emit("chainChanged", chain);
          return null;
        }
        if (method === "eth_sendTransaction") {
          const from = (params[0] as { from: string }).from;
          if (
            from.toLowerCase() !==
            (await rpc("eth_accounts"))[selected].toLowerCase()
          )
            throw Object.assign(
              new Error("Signing account does not match selected wallet."),
              { code: 4100 },
            );
          if (sessionStorage.getItem("trustbond-reject-next")) {
            sessionStorage.removeItem("trustbond-reject-next");
            throw Object.assign(new Error("User rejected the request."), {
              code: 4001,
            });
          }
        }
        return rpc(method, params);
      },
      on: (event: string, listener: (value: unknown) => void) => {
        (listeners[event] ??= []).push(listener);
      },
      removeListener: (event: string, listener: (value: unknown) => void) => {
        listeners[event] = (listeners[event] ?? []).filter(
          (item) => item !== listener,
        );
      },
    };
    Object.defineProperty(window, "ethereum", { value: wallet });
    Object.defineProperty(window, "selectTestWallet", {
      value: async (index: number) => {
        selected = index;
        sessionStorage.setItem("trustbond-test-wallet", String(index));
        emit(
          "accountsChanged",
          await wallet.request({ method: "eth_accounts" }),
        );
      },
    });
    Object.defineProperty(window, "selectTestChain", {
      value: (value: string) => {
        chain = value;
        sessionStorage.setItem("trustbond-test-chain", chain);
        emit("chainChanged", chain);
      },
    });
  });
}
export async function switchTestWallet(
  page: Page,
  index: number,
  address: string,
) {
  await page.evaluate(async (i) => {
    await (
      window as unknown as {
        selectTestWallet: (index: number) => Promise<void>;
      }
    ).selectTestWallet(i);
  }, index);
  await expect(
    page.getByRole("banner").getByTitle(new RegExp(address, "i")),
  ).toBeVisible();
}
