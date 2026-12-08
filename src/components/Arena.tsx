// Each ticket a little askew, its own way; straight under the pointer
const TILT = ['-rotate-[1.5deg]', 'rotate-1', 'rotate-[1.5deg]', '-rotate-1'];

/**
 * The esports games as tickets to their big event, two by two: the event and the game on the left, the game's logo
 * on the stub, past a dotted tear line. Under the pointer the ticket stands straight and its stub starts to come off.
 */
export default function Arena({
  games,
}: {
  games: { name: string; event: string; src: string }[];
}) {
  return (
    <ul className="grid w-full max-w-2xl gap-x-8 gap-y-6 sm:grid-cols-2">
      {games.map((g, i) => (
        <li
          key={g.name}
          className={`group ease-out-expo flex transition-transform duration-500 hover:-translate-y-1 hover:rotate-0 motion-reduce:transition-none ${TILT[i % TILT.length]}`}
        >
          <div className="ticket-main bg-paper text-coal flex flex-1 flex-col justify-between gap-4 rounded-l-md p-4 md:p-5">
            <p className="text-small text-coal/60">{g.name}</p>
            <p className="display text-[clamp(1.75rem,1.2rem+1.4vw,2.5rem)] leading-none">
              {g.event}
            </p>
          </div>
          <div className="ticket-stub bg-paper border-coal/25 ease-out-expo flex w-[34%] shrink-0 origin-bottom-left items-center justify-center rounded-r-md border-l-2 border-dashed p-3 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:rotate-[4deg] motion-reduce:transition-none">
            <img
              src={g.src}
              alt=""
              width={96}
              height={48}
              loading="lazy"
              className="h-10 w-full object-contain"
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
