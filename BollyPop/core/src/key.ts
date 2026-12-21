type Keyed = { readonly key: string };

export function sameKey(first: Keyed, second: Keyed): boolean {
  return first.key === second.key;
}

function separator(key: string): number {
  const cut = key.indexOf(':');
  if (cut < 1 || !key.slice(0, cut).trim() || !key.slice(cut + 1).trim()) {
    throw new RangeError('A key needs a category and a label');
  }
  return cut;
}

export function tagOf(key: string): string {
  return key.slice(0, separator(key));
}

export function textOf(key: string): string {
  return key.slice(separator(key) + 1);
}
