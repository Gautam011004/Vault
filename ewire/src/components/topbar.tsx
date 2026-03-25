import { useMemo, type ReactNode } from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { UnsafeBurnerWalletAdapter } from "@solana/wallet-adapter-wallets";
import {
  WalletModalProvider,
  WalletMultiButton,
} from "@solana/wallet-adapter-react-ui";
import { clusterApiUrl } from "@solana/web3.js";
import "@solana/wallet-adapter-react-ui/styles.css";

export const Wallet = ({ children }: { children?: ReactNode }) => {
  const network = WalletAdapterNetwork.Devnet;
  const endpoint = useMemo(() => clusterApiUrl(network), [network]);

  const wallets = useMemo(
    () => [new UnsafeBurnerWalletAdapter()],
    [network]
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <div className="min-h-screen bg-[#0B0B1A]">
            {/* Jupiter-style top nav */}
            <nav className="sticky top-0 z-50 border-b border-white/5 bg-[#0B0B1A]/80 backdrop-blur-xl">
              <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#00FFA3] to-[#03E1FF]">
                    <span className="text-sm font-bold text-black">eW</span>
                  </div>
                  <span className="text-lg font-semibold tracking-tight text-white">
                    eWire
                  </span>
                  <span className="rounded-full bg-[#00FFA3]/10 px-2 py-0.5 text-[10px] font-medium text-[#00FFA3]">
                    devnet
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <WalletMultiButton
                    style={{
                      background: "linear-gradient(135deg, #00FFA3 0%, #03E1FF 100%)",
                      color: "#000",
                      fontWeight: 600,
                      fontSize: "13px",
                      borderRadius: "12px",
                      height: "36px",
                      padding: "0 16px",
                    }}
                  />
                </div>
              </div>
            </nav>

            {children}
          </div>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
};
