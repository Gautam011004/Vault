import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { EwireBackend } from "../target/types/ewire_backend";
import { assert } from "chai";

describe("ewire-backend", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());
  const provider = anchor.getProvider();
  const program = anchor.workspace.ewireBackend as Program<EwireBackend>;
  const newAccount = anchor.web3.Keypair.generate();
  const contractor = anchor.web3.Keypair.generate();
  const client = anchor.web3.Keypair.generate();
  before(async () => {
    const sig1 = await provider.connection.requestAirdrop(
      contractor.publicKey,
      5 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(sig1);
  
    const sig2 = await provider.connection.requestAirdrop(
      client.publicKey,
      5 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(sig2);
  });
  it("Is initialized!", async () => {
    // Add your test here.
    const tx = await program.methods.intialize().accounts({
      vault: newAccount.publicKey,
      signer: anchor.getProvider().wallet.publicKey
    }).signers([newAccount]).
      rpc();
    console.log("Your transaction signature", tx);
  });

  it("Is deposited!", async () => {
    // Add your test here.
    const tx = await program.methods.deposit(new anchor.BN(3 *anchor.web3.LAMPORTS_PER_SOL)).accounts({
      vault: newAccount.publicKey,
      contractor: contractor.publicKey
    }).signers([contractor]).
      rpc();
    console.log("Your transaction signature", tx);
    const balance = await provider.connection.getBalance(newAccount.publicKey);
    assert(balance > 0)
  });

  it("Is withdrawn!", async () => {
    // Add your test here.
    const tx = await program.methods.withdraw().accounts({
      vault: newAccount.publicKey,
      client: client.publicKey
    }).rpc();
    console.log("Your transaction signature", tx);
    const balance = await provider.connection.getBalance(client.publicKey);
    assert(balance > 5)
  });
});
