import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import useNear from '../hooks/useNear';
import { capStyle, flat, pictures, type BoardName, type layout } from '../lib/board';
import clsx from '../lib/clsx';

/**
 * A board of keys (Cap), seen from the angle their pictures were rendered at. Its text size is the step from one key to the
 * next. The keys show once their pictures are decoded, half a screen ahead: left to the first paint, they dropped frames as
 * the board scrolled in. Each time, as the browser soon forgets a decoded picture it does not show.
 */
export default function Board({
  board,
  place,
  className,
  children,
  ...props
}: { board: BoardName; place: ReturnType<typeof layout> } & ComponentProps<'div'>) {
  const root = useRef<HTMLDivElement>(null);
  const near = useNear(root);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!near) return;
    let here = true;
    const decode = (src: string) => {
      const picture = new Image();
      picture.src = src;
      return picture.decode();
    };
    Promise.allSettled(pictures(board).map(decode)).then(() => here && setReady(true));
    return () => {
      here = false;
      setReady(false);
    };
  }, [near, board]);

  return (
    <div
      ref={root}
      {...props}
      style={place.size}
      data-ready={ready || undefined}
      className={clsx('group/board relative shrink-0', className)}
    >
      {/* Downloads the keys' pictures well ahead, never drawn itself */}
      {pictures(board).map((src) => (
        <img key={src} src={src} alt="" loading="lazy" className="invisible absolute size-full" />
      ))}
      <div aria-hidden style={place.base} className="key-board absolute rounded-[0.3em]" />
      {children}
    </div>
  );
}

/**
 * One key of a board: its picture, and on those without a logo its name (`label`). Its parent, a `group`, gives its place and
 * must let the pointer through: the key's outline at rest catches it, never moves, and hides what sinks into the board.
 */
export function Cap({
  board,
  name,
  label,
  dark,
  pressed,
}: {
  board: BoardName;
  name: string;
  label?: string;
  // Dark letters, on a light key
  dark?: boolean;
  pressed: boolean;
}) {
  const cap = capStyle(board, name);
  if (!cap) return null;
  const onTop = { top: cap.top, transform: `translate(-50%, -50%) ${flat(board)}` };
  return (
    <span style={{ clipPath: cap.clip }} className="pointer-events-auto absolute inset-0">
      {/* Half its height, in 70 ms, as on the video; back up a little slower. By its top, never a transform: Safari would
          give it and the keys around it layers for that time, each set a pixel off, and the whole board shook */}
      <span
        style={{ ...cap.picture, top: pressed ? cap.down : '0' } as CSSProperties}
        className={clsx(
          'absolute inset-x-0 h-full transition-[top] ease-out group-data-ready/board:bg-(image:--picture)',
          pressed ? 'duration-70' : 'duration-120',
        )}
      >
        {cap.blank && (
          <span
            style={onTop}
            className={clsx(
              'absolute left-1/2 grid leading-none font-medium whitespace-nowrap',
              dark ? 'text-coal' : 'text-white',
            )}
          >
            {/* As large as fits: the longest name (Tesseract.js) fills its two steps, those of a space bar have room */}
            <span className={cap.units > 2 ? 'text-[0.36em]' : 'text-[0.27em]'}>{label}</span>
          </span>
        )}
        {/* The focus ring, laid on the top of the key: around the button, the keys in front cut it */}
        <span
          style={{ ...onTop, width: `${cap.units - 0.22}em` }}
          className="outline-coal absolute left-1/2 hidden h-[0.78em] rounded-[0.14em] border-2 border-white outline-2 group-focus-visible:block"
        />
      </span>
    </span>
  );
}
