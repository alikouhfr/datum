export type MapPin = {
  ref: string;
  lng: number;
  lat: number;
  label: string;
  tag: string;
};

export type MetroPoint = {
  name: string;
  walkMin: number;
  lng: number;
  lat: number;
};

export type MapViewProps = {
  pins: MapPin[];
  selectedRef?: string | null;
  metro?: MetroPoint | null;
  onSelectPin?: (ref: string) => void;
  onPick?: (point: { lng: number; lat: number }) => void;
  fitPins?: boolean;
  singleZoom?: number;
  ariaLabel: string;
  className?: string;
  workerUrl?: string;
};
