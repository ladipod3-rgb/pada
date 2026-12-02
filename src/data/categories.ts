export const CATEGORIES = {
  id: { label: "ID cards", hint: "Student ID, ATM card, NIN slip" },
  phone: { label: "Phones", hint: "Phones and tablets" },
  laptop: { label: "Laptops", hint: "Laptops and hard drives" },
  accessory: { label: "Gadgets", hint: "Earbuds, chargers, calculators" },
  keys: { label: "Keys", hint: "Room, locker and vehicle keys" },
  bag: { label: "Bags and wallets", hint: "Backpacks, purses, wallets" },
  books: { label: "Books and notes", hint: "Textbooks, notes, project files" },
  clothing: { label: "Clothing", hint: "Clothes, shoes, lab coats" },
  jewellery: { label: "Watches and jewellery", hint: "Watches, rings, glasses" },
  other: { label: "Something else", hint: "Anything not listed here" },
} as const;

export type Category = keyof typeof CATEGORIES;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as [Category, ...Category[]];
