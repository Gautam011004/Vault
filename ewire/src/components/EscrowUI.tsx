import { useState, useCallback } from "react";
import { PublicKey } from "@solana/web3.js";
import { useEscrowProgram } from "../hooks/useEscrowProgram";

type Tab = "create" | "deposit" | "withdraw";

type TxStatus = {
  type: "idle" | "loading" | "success" | "error";
  message?: string;
  txSig?: string;
};

export const EscrowUI = () => {
  const {
    initialize,
    deposit,
    withdraw,
    getVaultBalance,
    connected,
    publicKey,
  } = useEscrowProgram();

  const [activeTab, setActiveTab] = useState<Tab>("create");
  const [txStatus, setTxStatus] = useState<TxStatus>({ type: "idle" });

  // Create escrow state
  const [createdVault, setCreatedVault] = useState<{
    publicKey: string;
    secretKey: string;
  } | null>(null);

  // Deposit state
  const [depositVaultAddr, setDepositVaultAddr] = useState("");
  const [depositAmount, setDepositAmount] = useState("");

  // Withdraw state
  const [withdrawVaultAddr, setWithdrawVaultAddr] = useState("");
  const [withdrawClientAddr, setWithdrawClientAddr] = useState("");
  const [vaultBalance, setVaultBalance] = useState<number | null>(null);

  const resetStatus = () => setTxStatus({ type: "idle" });

  const handleInitialize = useCallback(async () => {
    if (!connected) return;
    setTxStatus({ type: "loading", message: "Creating escrow vault..." });
    try {
      const { vaultKeypair, txSig } = await initialize();
      setCreatedVault({
        publicKey: vaultKeypair.publicKey.toBase58(),
        secretKey: `[${Array.from(vaultKeypair.secretKey).join(",")}]`,
      });
      setTxStatus({
        type: "success",
        message: "Vault created!",
        txSig,
      });
    } catch (err: any) {
      setTxStatus({ type: "error", message: err?.message || "Failed to create vault" });
    }
  }, [connected, initialize]);

  const handleDeposit = useCallback(async () => {
    if (!connected || !depositVaultAddr || !depositAmount) return;
    setTxStatus({ type: "loading", message: "Depositing SOL..." });
    try {
      const vaultPubkey = new PublicKey(depositVaultAddr);
      const amount = parseFloat(depositAmount);
      if (isNaN(amount) || amount <= 0) throw new Error("Invalid amount");
      const txSig = await deposit(vaultPubkey, amount);
      setTxStatus({
        type: "success",
        message: `Deposited ${amount} SOL`,
        txSig,
      });
      setDepositAmount("");
    } catch (err: any) {
      setTxStatus({ type: "error", message: err?.message || "Deposit failed" });
    }
  }, [connected, deposit, depositVaultAddr, depositAmount]);

  const handleWithdraw = useCallback(async () => {
    if (!connected || !withdrawVaultAddr || !withdrawClientAddr) return;
    setTxStatus({ type: "loading", message: "Withdrawing funds..." });
    try {
      const vaultPubkey = new PublicKey(withdrawVaultAddr);
      const clientPubkey = new PublicKey(withdrawClientAddr);
      const txSig = await withdraw(vaultPubkey, clientPubkey);
      setTxStatus({
        type: "success",
        message: "Funds withdrawn!",
        txSig,
      });
      setVaultBalance(null);
    } catch (err: any) {
      setTxStatus({ type: "error", message: err?.message || "Withdraw failed" });
    }
  }, [connected, withdraw, withdrawVaultAddr, withdrawClientAddr]);

  const handleCheckBalance = useCallback(async () => {
    if (!withdrawVaultAddr) return;
    try {
      const balance = await getVaultBalance(new PublicKey(withdrawVaultAddr));
      setVaultBalance(balance);
    } catch {
      setVaultBalance(null);
    }
  }, [getVaultBalance, withdrawVaultAddr]);

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: "create", label: "Create", icon: "+" },
    { key: "deposit", label: "Deposit", icon: "\u2193" },
    { key: "withdraw", label: "Withdraw", icon: "\u2191" },
  ];

  return (
    <div className="flex min-h-[calc(100vh-60px)] flex-col items-center px-4 pt-12 pb-20">
      {/* Hero text */}
      <div className="mb-8 text-center">
        <h1 className="bg-gradient-to-r from-[#00FFA3] via-[#03E1FF] to-[#AB6EF9] bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
          Escrow Protocol
        </h1>
        <p className="mt-2 text-sm text-[#8B8CA7]">
          Lock SOL in a trustless vault. Deposit and withdraw on-chain.
        </p>
      </div>

      {/* Main card */}
      <div className="w-full max-w-[480px]">
        <div className="rounded-2xl border border-white/[0.06] bg-[#131324]/80 shadow-2xl shadow-black/40 backdrop-blur-xl">
          {/* Tab bar */}
          <div className="flex border-b border-white/[0.06]">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  resetStatus();
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 py-3.5 text-sm font-medium transition-colors ${
                  activeTab === tab.key
                    ? "border-b-2 border-[#00FFA3] text-white"
                    : "text-[#8B8CA7] hover:text-white/70"
                }`}
              >
                <span className="text-xs">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5">
            {/* Connected wallet indicator */}
            {connected && publicKey && (
              <div className="mb-4 flex items-center gap-2 rounded-xl bg-[#00FFA3]/[0.06] px-3 py-2">
                <div className="h-2 w-2 rounded-full bg-[#00FFA3]" />
                <span className="text-xs text-[#00FFA3]">
                  {publicKey.toBase58().slice(0, 4)}...{publicKey.toBase58().slice(-4)}
                </span>
              </div>
            )}

            {!connected && (
              <div className="rounded-xl bg-[#AB6EF9]/[0.06] px-4 py-8 text-center">
                <p className="text-sm text-[#AB6EF9]">
                  Connect your wallet to get started
                </p>
              </div>
            )}

            {/* CREATE TAB */}
            {connected && activeTab === "create" && (
              <div className="space-y-4">
                <p className="text-xs text-[#8B8CA7]">
                  Initialize a new escrow vault on-chain. You'll receive the vault
                  address to share with your counterparty.
                </p>

                <button
                  onClick={handleInitialize}
                  disabled={txStatus.type === "loading"}
                  className="w-full rounded-xl bg-gradient-to-r from-[#00FFA3] to-[#03E1FF] py-3.5 text-sm font-bold text-black transition-all hover:shadow-lg hover:shadow-[#00FFA3]/20 disabled:opacity-50"
                >
                  {txStatus.type === "loading" ? (
                    <span className="inline-flex items-center gap-2">
                      <Spinner /> Creating...
                    </span>
                  ) : (
                    "Create Escrow Vault"
                  )}
                </button>

                {createdVault && (
                  <div className="space-y-3 rounded-xl border border-[#00FFA3]/20 bg-[#00FFA3]/[0.04] p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#00FFA3]">
                      Vault Created
                    </h3>
                    <FieldCopy label="Vault Address" value={createdVault.publicKey} />
                    <FieldCopy
                      label="Vault Keypair (save this!)"
                      value={createdVault.secretKey}
                      sensitive
                    />
                  </div>
                )}
              </div>
            )}

            {/* DEPOSIT TAB */}
            {connected && activeTab === "deposit" && (
              <div className="space-y-4">
                <InputField
                  label="Vault Address"
                  placeholder="Paste vault public key"
                  value={depositVaultAddr}
                  onChange={setDepositVaultAddr}
                />

                <div className="rounded-xl border border-white/[0.06] bg-[#0B0B1A] p-4">
                  <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#8B8CA7]">
                    Amount
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.001"
                      min="0"
                      className="w-full bg-transparent text-2xl font-semibold text-white outline-none placeholder:text-[#2A2B45] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      placeholder="0.00"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                    />
                    <div className="flex items-center gap-1.5 rounded-lg bg-[#1D1E35] px-3 py-1.5">
                      <div className="h-4 w-4 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]" />
                      <span className="text-sm font-semibold text-white">SOL</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleDeposit}
                  disabled={
                    txStatus.type === "loading" || !depositVaultAddr || !depositAmount
                  }
                  className="w-full rounded-xl bg-gradient-to-r from-[#00FFA3] to-[#03E1FF] py-3.5 text-sm font-bold text-black transition-all hover:shadow-lg hover:shadow-[#00FFA3]/20 disabled:opacity-50"
                >
                  {txStatus.type === "loading" ? (
                    <span className="inline-flex items-center gap-2">
                      <Spinner /> Depositing...
                    </span>
                  ) : (
                    "Deposit SOL"
                  )}
                </button>
              </div>
            )}

            {/* WITHDRAW TAB */}
            {connected && activeTab === "withdraw" && (
              <div className="space-y-4">
                <InputField
                  label="Vault Address"
                  placeholder="Paste vault public key"
                  value={withdrawVaultAddr}
                  onChange={(v) => {
                    setWithdrawVaultAddr(v);
                    setVaultBalance(null);
                  }}
                />

                {withdrawVaultAddr && (
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0B0B1A] px-4 py-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#8B8CA7]">
                        Vault Balance
                      </p>
                      <p className="text-lg font-semibold text-white">
                        {vaultBalance !== null ? `${vaultBalance} SOL` : "--"}
                      </p>
                    </div>
                    <button
                      onClick={handleCheckBalance}
                      className="rounded-lg bg-[#1D1E35] px-3 py-1.5 text-xs font-medium text-[#03E1FF] transition hover:bg-[#252642]"
                    >
                      Check
                    </button>
                  </div>
                )}

                <InputField
                  label="Recipient Address"
                  placeholder="Wallet to receive funds"
                  value={withdrawClientAddr}
                  onChange={setWithdrawClientAddr}
                />

                <button
                  onClick={handleWithdraw}
                  disabled={
                    txStatus.type === "loading" ||
                    !withdrawVaultAddr ||
                    !withdrawClientAddr
                  }
                  className="w-full rounded-xl bg-gradient-to-r from-[#AB6EF9] to-[#03E1FF] py-3.5 text-sm font-bold text-black transition-all hover:shadow-lg hover:shadow-[#AB6EF9]/20 disabled:opacity-50"
                >
                  {txStatus.type === "loading" ? (
                    <span className="inline-flex items-center gap-2">
                      <Spinner /> Withdrawing...
                    </span>
                  ) : (
                    "Withdraw All Funds"
                  )}
                </button>
              </div>
            )}

            {/* Transaction status toast */}
            {txStatus.type !== "idle" && txStatus.type !== "loading" && (
              <div
                className={`mt-4 rounded-xl border px-4 py-3 ${
                  txStatus.type === "success"
                    ? "border-[#00FFA3]/20 bg-[#00FFA3]/[0.06]"
                    : "border-red-500/20 bg-red-500/[0.06]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        txStatus.type === "success" ? "text-[#00FFA3]" : "text-red-400"
                      }`}
                    >
                      {txStatus.type === "success" ? "Success" : "Error"}
                    </p>
                    <p className="mt-0.5 text-xs text-[#8B8CA7]">{txStatus.message}</p>
                    {txStatus.txSig && (
                      <a
                        href={`https://explorer.solana.com/tx/${txStatus.txSig}?cluster=devnet`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block text-xs text-[#03E1FF] underline decoration-[#03E1FF]/30 hover:decoration-[#03E1FF]"
                      >
                        View on Explorer &rarr;
                      </a>
                    )}
                  </div>
                  <button
                    onClick={resetStatus}
                    className="text-xs text-[#8B8CA7] hover:text-white"
                  >
                    &times;
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer info */}
        <p className="mt-4 text-center text-[11px] text-[#8B8CA7]/60">
          eWire Escrow Protocol &middot; Solana Devnet &middot; Built with Anchor
        </p>
      </div>
    </div>
  );
};

/* ---- Utility components ---- */

const Spinner = () => (
  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
    />
  </svg>
);

const InputField = ({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) => (
  <div>
    <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#8B8CA7]">
      {label}
    </label>
    <input
      className="w-full rounded-xl border border-white/[0.06] bg-[#0B0B1A] px-4 py-3 text-sm text-white outline-none ring-[#00FFA3]/30 placeholder:text-[#2A2B45] focus:border-[#00FFA3]/40 focus:ring-2"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

const FieldCopy = ({
  label,
  value,
  sensitive,
}: {
  label: string;
  value: string;
  sensitive?: boolean;
}) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[11px] font-medium text-[#8B8CA7]">{label}</span>
        <button
          onClick={copy}
          className="text-[11px] font-medium text-[#00FFA3] hover:text-[#00FFA3]/80"
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <div className="truncate rounded-lg bg-[#0B0B1A] px-3 py-2 font-mono text-[11px] text-[#8B8CA7]">
        {sensitive ? value.slice(0, 20) + "..." : value}
      </div>
    </div>
  );
};
