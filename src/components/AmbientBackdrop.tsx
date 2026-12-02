export default function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="ambient-orbs pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      <div className="absolute -top-28 -left-24 h-[34rem] w-[34rem] rounded-full bg-emerald-300/35 blur-3xl" />
      <div className="absolute -top-20 right-[-6rem] h-[30rem] w-[30rem] rounded-full bg-amber-200/45 blur-3xl" />
      <div className="absolute top-[34%] left-[22%] h-[28rem] w-[28rem] rounded-full bg-sky-200/40 blur-3xl" />
      <div className="absolute top-[48%] right-[12%] h-[26rem] w-[26rem] rounded-full bg-teal-200/40 blur-3xl" />
      <div className="absolute -bottom-28 left-[10%] h-[30rem] w-[30rem] rounded-full bg-lime-200/30 blur-3xl" />
    </div>
  );
}
