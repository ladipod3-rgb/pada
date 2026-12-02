import { PLACE_KINDS, PLACES, type Place } from "@/data/places";

/** "Health Sciences Lecture Theatre A (HSLTA)", unless the nickname adds nothing. */
function optionLabel({ name, aka }: Place) {
  const nick = aka[0];
  return nick && !name.toLowerCase().includes(nick.toLowerCase()) ? `${name} (${nick})` : name;
}

/** Grouped <option>s. A native select gives every phone its own best picker for free. */
export function PlaceOptions() {
  return Object.entries(PLACE_KINDS).map(([kind, { label }]) => (
    <optgroup key={kind} label={label}>
      {PLACES.filter((place) => place.kind === kind).map((place) => (
        <option key={place.slug} value={place.slug}>
          {optionLabel(place)}
        </option>
      ))}
    </optgroup>
  ));
}
