import ScanningFlow from "../components/ScanningFlow";
import MessageSidebar from "../components/MessageSidebar";

export default function Home() {
  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 lg:grid-cols-[1fr_380px]">
        <section className="min-h-screen">
          <ScanningFlow />
        </section>

        <aside className="border-l border-zinc-800 bg-zinc-950/80">
          <MessageSidebar threadId="cmo7iy3520000j9k1y3fe0y04" />
        </aside>
      </div>
    </main>
  );
}