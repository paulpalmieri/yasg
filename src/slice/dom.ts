// The few helpers the console is built with.
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, parent: HTMLElement, cls = '', text = '') {
  const node = document.createElement(tag);
  node.className = cls;
  if (text) node.textContent = text;
  parent.appendChild(node);
  return node;
}
export function label(node: HTMLElement, s: string) {
  if (node.textContent !== s) node.textContent = s;
}
export function button(parent: HTMLElement, text: string, fn: () => void, tip = '') {
  const node = el('button', parent, '', text);
  node.type = 'button'; node.tabIndex = -1;
  node.onclick = fn;
  if (tip) node.title = tip;
  return node;
}
export function pressed(node: HTMLElement, on: boolean) {
  node.setAttribute('aria-pressed', String(on));
}
