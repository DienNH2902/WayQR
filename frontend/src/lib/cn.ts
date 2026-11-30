/** Ghép class CSS, bỏ giá trị rỗng/false. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter((c): c is string => typeof c === 'string' && c !== '').join(' ');
}
