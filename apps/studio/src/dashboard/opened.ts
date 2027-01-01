export type Opened =
  | { readonly kind: "session"; readonly id: string }
  | { readonly kind: "type"; readonly id: string }
  | { readonly kind: "film"; readonly id: string }
  | { readonly kind: "focus" }
  | { readonly kind: "asked" }
  | { readonly kind: "liked" }
  | { readonly kind: "speed" }
  | { readonly kind: "models" }
  | { readonly kind: "credits" };

export type Open = (what: Opened) => void;
