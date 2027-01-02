/** A soft squash, a hop and a settle, like something made of jelly. Adds to whatever movement the mascot already has. */
export function hop(target: Element | null | undefined) {
  target?.animate?.([
    { transform: 'none', easing: 'ease-out' },
    { transform: 'scale(1.07,.9)', offset: .16, easing: 'cubic-bezier(.2,.7,.3,1)' },
    { transform: 'translateY(-5%) scale(.96,1.05)', offset: .42, easing: 'ease-in' },
    { transform: 'scale(1.04,.96)', offset: .66, easing: 'ease-out' },
    { transform: 'scale(.99,1.01)', offset: .84 },
    { transform: 'none' },
  ], { duration: 720, composite: 'add' })
}
