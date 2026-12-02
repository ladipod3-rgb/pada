"use client";

import { Camera, MapPin, Trash2 } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Adire } from "@/components/adire";
import { CampusMap } from "@/components/campus-map";
import { FormError, SelectField, TextArea, TextField } from "@/components/form";
import { PlaceOptions } from "@/components/place-options";
import { button, CategoryIcon, Stamp } from "@/components/ui";
import { CATEGORIES, CATEGORY_KEYS, type Category } from "@/data/categories";
import { placeName } from "@/data/places";
import { formatDay } from "@/lib/dates";
import { compressPhoto } from "@/lib/photo";
import { fieldErrors, itemSchema, type FieldErrors } from "@/lib/validation";
import { createItem } from "@/server/actions/items";

type Type = "lost" | "found";
type Photo = { file: File; url: string };

type Props = { initialType?: Type; initialPlace?: string; today: string; earliest: string };

const TYPE_COPY = {
  lost: {
    title: "I lost it",
    text: "Let whoever finds it reach you",
    on: "has-checked:bg-lost",
  },
  found: { title: "I found it", text: "Help it get back to its owner", on: "has-checked:bg-found" },
} as const;

export function ReportForm({ initialType, initialPlace, today, earliest }: Props) {
  const [type, setType] = useState<Type | undefined>(initialType);
  const [category, setCategory] = useState<Category>();
  const [values, setValues] = useState({
    title: "",
    description: "",
    place: initialPlace ?? "",
    placeDetail: "",
    occurredOn: today,
    heldAt: "",
    question: "",
  });
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => () => URL.revokeObjectURL(photo?.url ?? ""), [photo]);

  // After a failed submit, take people to the first thing to fix.
  useEffect(() => {
    if (Object.values(errors).some(Boolean)) {
      form.current
        ?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid=true] input")
        ?.focus();
    }
  }, [errors]);

  const clearError = (name: string) =>
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));

  const bind = (name: keyof typeof values) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [name]: value }));
    },
    onBlur: () => clearError(name),
  });

  const choosePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPreparing(true);
    clearError("photo");
    try {
      const compressed = await compressPhoto(file);
      setPhoto({ file: compressed, url: URL.createObjectURL(compressed) });
    } catch {
      setErrors((current) => ({
        ...current,
        photo: "We could not read that photo. Try a JPG or a screenshot.",
      }));
    } finally {
      setPreparing(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const data = { type, category, ...values };
    // Same schema as the server, so nobody spends data to learn a field was missing.
    const parsed = itemSchema.safeParse(data);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    const body = new FormData();
    for (const [name, value] of Object.entries(data)) if (value) body.set(name, value);
    if (photo) body.set("photo", photo.file);

    startTransition(async () => {
      try {
        const result = await createItem(body);
        if (result?.errors) setErrors(result.errors);
      } catch (error) {
        // Redirects travel as errors and must keep going.
        if (
          error &&
          typeof error === "object" &&
          "digest" in error &&
          String(error.digest).startsWith("NEXT_")
        ) {
          throw error;
        }
        setErrors({ form: "We could not reach the server. Check your connection and try again." });
      }
    });
  };

  const isFound = type === "found";

  return (
    <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_20rem] lg:gap-16">
      <form ref={form} onSubmit={submit} noValidate className="max-w-2xl space-y-10">
        <fieldset data-invalid={Boolean(errors.type)}>
          <legend className="sr-only">Did you lose it or find it?</legend>
          <div className="grid grid-cols-2 gap-3">
            {(Object.keys(TYPE_COPY) as Type[]).map((key) => (
              <label
                key={key}
                className={`cursor-pointer rounded-xl border-[1.5px] border-transparent bg-white p-4 transition-colors hover:border-adire-600 has-checked:border-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-adire-600 sm:p-5 ${TYPE_COPY[key].on}`}
              >
                <input
                  type="radio"
                  name="type"
                  value={key}
                  checked={type === key}
                  onChange={() => {
                    setType(key);
                    clearError("type");
                  }}
                  className="sr-only"
                />
                <span className="display block text-xl sm:text-2xl">{TYPE_COPY[key].title}</span>
                <span className="mt-1 block text-[0.95rem]">{TYPE_COPY[key].text}</span>
              </label>
            ))}
          </div>
          <Problem message={errors.type} />
        </fieldset>

        <fieldset data-invalid={Boolean(errors.category)}>
          <legend className="display mb-4 text-2xl">What is it?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {CATEGORY_KEYS.map((key) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg border-[1.5px] border-transparent bg-white p-3 text-sm leading-tight font-semibold hover:border-adire-600 has-checked:bg-adire-700 has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-adire-600 sm:flex-col sm:items-start"
              >
                <input
                  type="radio"
                  name="category"
                  value={key}
                  checked={category === key}
                  onChange={() => {
                    setCategory(key);
                    clearError("category");
                  }}
                  className="sr-only"
                />
                <CategoryIcon category={key} className="size-5 shrink-0" />
                {CATEGORIES[key].label}
              </label>
            ))}
          </div>
          <Problem message={errors.category} />

          <div className="mt-6 space-y-6">
            <TextField
              label="Short name"
              placeholder="Black Casio calculator"
              maxLength={80}
              autoComplete="off"
              {...bind("title")}
            />
            <TextArea
              label="Description"
              hint={
                isFound
                  ? "Describe it, but keep one detail back. You will use it to check who really owns it."
                  : "Colour, brand, marks, stickers. Anything that tells yours apart from the rest."
              }
              rows={4}
              maxLength={800}
              {...bind("description")}
            />
            <div>
              <p className="mb-1.5 font-bold">
                Photo <span className="font-normal text-muted">(optional)</span>
              </p>
              {photo ? (
                <div className="flex items-center gap-4 rounded-lg bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                  <img
                    src={photo.url}
                    alt="Your photo"
                    className="size-16 rounded-md object-cover"
                  />
                  <p className="flex-1 text-sm text-muted">
                    Ready, {Math.round(photo.file.size / 1024)} KB. Location data has been removed.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPhoto(null)}
                    aria-label="Remove photo"
                    className="grid size-11 place-items-center rounded-md text-muted hover:text-lost-deep"
                  >
                    <Trash2 aria-hidden className="size-5" />
                  </button>
                </div>
              ) : (
                <label className="flex min-h-20 cursor-pointer items-center justify-center gap-3 rounded-lg border-2 border-dashed border-adire-300 px-4 text-center font-semibold hover:border-adire-600 hover:bg-white has-focus-visible:outline-3 has-focus-visible:outline-adire-600">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={choosePhoto}
                    className="sr-only"
                    disabled={preparing}
                  />
                  <Camera aria-hidden className="size-5" />
                  {preparing ? "Preparing photo…" : "Add a photo"}
                </label>
              )}
              {category === "id" ? (
                <p className="mt-2 text-sm text-muted">
                  Cover the name and number on ID and bank cards before taking the photo.
                </p>
              ) : null}
              <Problem message={errors.photo} />
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="display mb-4 text-2xl">Where and when?</legend>
          <div className="space-y-6">
            <SelectField label="Place" {...bind("place")}>
              <option value="">Choose a hall, theatre or building</option>
              <PlaceOptions />
            </SelectField>
            <div>
              <p className="mb-2 text-[0.95rem] text-muted">
                Or tap the spot on the map. Pinch or scroll to zoom.
              </p>
              <CampusMap
                counts={{}}
                showPlaces
                interactive
                selected={values.place || null}
                onSelect={(slug) => {
                  setValues((current) => ({ ...current, place: slug }));
                  clearError("place");
                }}
                className="relative h-64 rounded-xl sm:h-80"
              />
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <TextField
                label="Exact spot (optional)"
                placeholder="Third row, near the door"
                maxLength={120}
                {...bind("placeDetail")}
              />
              <TextField
                label={isFound ? "Date you found it" : "Date you lost it"}
                type="date"
                min={earliest}
                max={today}
                {...bind("occurredOn")}
              />
            </div>
          </div>
        </fieldset>

        {isFound ? (
          <fieldset className="animate-rise">
            <legend className="display mb-4 text-2xl">How will you know the owner?</legend>
            <div className="space-y-6">
              <TextField
                label="Question for the owner"
                hint="Only someone who owns it should know the answer. You will see every reply."
                placeholder="What is written on the back?"
                maxLength={160}
                {...bind("question")}
              />
              <TextField
                label="Where is it now? (optional)"
                hint="Stays private until you accept someone as the owner."
                placeholder="With me in Fajuyi Hall"
                maxLength={120}
                {...bind("heldAt")}
              />
            </div>
          </fieldset>
        ) : null}

        <div className="space-y-4">
          <FormError
            message={
              errors.form ??
              (Object.values(errors).some(Boolean) ? "A few things need fixing above." : undefined)
            }
          />
          <button
            className={button(type ?? "primary", "min-h-14 w-full text-lg sm:w-auto sm:px-10")}
            disabled={pending || preparing}
          >
            {pending ? "Posting…" : "Post report"}
          </button>
        </div>
      </form>

      <aside aria-hidden className="hidden lg:block">
        <div className="sticky top-8">
          <div className="tag-swing pointer-events-none">
            <div className="tag-shape rounded-b-xl bg-white">
              <div className="tag-hole relative aspect-[4/3] overflow-hidden bg-adire-800">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                  <img src={photo.url} alt="" className="absolute inset-0 size-full object-cover" />
                ) : (
                  <Adire
                    seed={values.title || "new"}
                    category={category ?? "other"}
                    className="absolute inset-0"
                  />
                )}
                {type ? <Stamp kind={type} className="absolute bottom-2.5 left-2.5" /> : null}
              </div>
              <div className="p-5">
                <p className="text-lg leading-snug font-bold break-words">
                  {values.title || "Your item"}
                </p>
                <p className="mt-1.5 flex gap-1.5 text-muted">
                  <MapPin className="mt-1 size-4 shrink-0" />
                  {values.place ? placeName(values.place) : "Somewhere on campus"}
                </p>
                <div className="perforated mt-4" />
                <p className="mt-2 text-sm text-muted">
                  {values.occurredOn ? formatDay(values.occurredOn) : ""}
                </p>
              </div>
            </div>
          </div>
          <p className="mt-5 text-center text-sm text-muted">
            A preview of your card. Items without a photo get their own adire cloth.
          </p>
        </div>
      </aside>
    </div>
  );
}

function Problem({ message }: { message?: string }) {
  return message ? (
    <p className="mt-2 text-[0.95rem] font-medium text-lost-deep">{message}</p>
  ) : null;
}
