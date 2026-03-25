import { useMemo } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Program, AnchorProvider, BN } from "@coral-xyz/anchor";
import { Keypair, PublicKey, SystemProgram, LAMPORTS_PER_SOL } from "@solana/web3.js";
import idl from "../idl/ewire_backend.json";

const PROGRAM_ID = new PublicKey("EmPpwuoXHKWpg2zFzJ3cZNwdyKS8Kp7uJLpz4zEZiHuX");

export type EscrowProgram = Program<typeof idl>;

export const useEscrowProgram = () => {
  const { connection } = useConnection();
  const wallet = useWallet();

  const provider = useMemo(() => {
    if (!wallet.publicKey || !wallet.signTransaction) return null;
    return new AnchorProvider(connection, wallet as never, {
      commitment: "confirmed",
    });
  }, [connection, wallet]);

  const program = useMemo(() => {
    if (!provider) return null;
    return new Program(idl as never, provider);
  }, [provider]);

  const initialize = async (): Promise<{ vaultKeypair: Keypair; txSig: string }> => {
    if (!program || !provider) throw new Error("Wallet not connected");
    const vaultKeypair = Keypair.generate();
    const txSig = await (program.methods as any)
      .intialize()
      .accounts({
        vault: vaultKeypair.publicKey,
        signer: provider.wallet.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([vaultKeypair])
      .rpc();
    return { vaultKeypair, txSig };
  };

  const deposit = async (vaultPubkey: PublicKey, amountSol: number): Promise<string> => {
    if (!program || !provider) throw new Error("Wallet not connected");
    const lamports = new BN(amountSol * LAMPORTS_PER_SOL);
    const txSig = await (program.methods as any)
      .deposit(lamports)
      .accounts({
        vault: vaultPubkey,
        contractor: provider.wallet.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .rpc();
    return txSig;
  };

  const withdraw = async (vaultPubkey: PublicKey, clientPubkey: PublicKey): Promise<string> => {
    if (!program || !provider) throw new Error("Wallet not connected");
    const txSig = await (program.methods as any)
      .withdraw()
      .accounts({
        vault: vaultPubkey,
        client: clientPubkey,
        systemProgram: SystemProgram.programId,
      })
      .rpc();
    return txSig;
  };

  const getVaultBalance = async (vaultPubkey: PublicKey): Promise<number> => {
    const balance = await connection.getBalance(vaultPubkey);
    return balance / LAMPORTS_PER_SOL;
  };

  return {
    program,
    provider,
    initialize,
    deposit,
    withdraw,
    getVaultBalance,
    connected: !!wallet.publicKey,
    publicKey: wallet.publicKey,
    PROGRAM_ID,
  };
};
