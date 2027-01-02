import type { BarShapeProps } from 'recharts';

type Bounds = Pick<BarShapeProps, 'x' | 'y' | 'width' | 'height'>;
const columnCount = (width: number) => Math.min(3, Math.max(1, Math.floor(width / 5)));
const rowPitch = (width: number) => Math.min(9, Math.max(4, (width / columnCount(width)) * 1.3));

// Round caps turn each zero-length dash into a dot. Keep one path per layer
// even when a wide time bucket has several columns.
function columns({ x, width }: Bounds, bottom: number, top: number) {
  const count = columnCount(width);
  return Array.from(
    { length: count },
    (_, i) => `M${x + ((i + 0.5) * width) / count},${bottom}V${top}`,
  ).join('');
}

function background(bounds: Bounds) {
  const { y, height, width } = bounds;
  const pitch = rowPitch(width);
  if (width < 3 || height < pitch) return <g />;
  return (
    <path
      d={columns(bounds, y + height - pitch / 2, y)}
      stroke="currentColor"
      strokeOpacity={0.13}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeDasharray={`0 ${pitch}`}
    />
  );
}

function renderDots(props: Bounds & Pick<BarShapeProps, 'fill' | 'isActive'>) {
  const { y, height, width, fill, isActive } = props;
  if (height <= 0 || width <= 0) return <g />;

  const pitch = rowPitch(width);
  const diameter = Math.min(pitch * 0.62, width, height);
  const tip = y + diameter / 2;
  const bottom = y + height - pitch / 2;
  return (
    <g
      stroke={fill}
      strokeLinecap="round"
      style={isActive ? { filter: `drop-shadow(0 0 4px ${fill})` } : undefined}
    >
      {bottom > tip + pitch * 0.7 && (
        <path
          d={columns(props, bottom, tip + pitch * 0.7)}
          strokeWidth={Math.min(width, pitch * (isActive ? 0.56 : 0.45))}
          strokeOpacity={isActive ? 1 : 0.58}
          strokeDasharray={`0 ${pitch}`}
        />
      )}
      <path d={columns(props, tip, tip)} strokeWidth={diameter} />
    </g>
  );
}

export const matrixBarProps = {
  shape: renderDots,
  activeBar: true,
  background,
  maxBarSize: 40,
  isAnimationActive: false,
  minPointSize: (value: unknown) => (typeof value === 'number' && value > 0 ? 2 : 0),
};
