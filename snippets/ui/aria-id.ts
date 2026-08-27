export function getAriaId(
  component: string,
  id: string,
  element: string,
) {
  return `${component}-${id}-${element}`;
}
