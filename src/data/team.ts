/** Who's behind the studio, shown on the homepage and the About page. `ring` and `fadeFrom` style the homepage
 *  portrait. LinkedIn links come from each person. */
export type Person = { id: string; name: string; handle?: string; role: string; ring: string; fadeFrom: string; linkedin?: string }

export const people: Person[] = [
  { id: 'femi', name: 'Lawal Oluwafemi', handle: 'Femoskeydev', role: 'CEO & Designer', ring: '#c8fdce', fadeFrom: 'rgba(124,124,124,0)', linkedin: 'https://www.linkedin.com/in/oluwafemilawal/' },
  { id: 'ayomide', name: 'Lawal Ayomide', handle: 'AYCODEZ', role: 'Developer', ring: '#6a9dff', fadeFrom: 'rgba(255,255,255,0)', linkedin: 'https://www.linkedin.com/in/ayomide-elijah-lawal-a7b84a344/' },
  { id: 'david', name: 'David Okechukwu', role: 'Designer', ring: '#ffd5bf', fadeFrom: 'rgba(255,255,255,0)', linkedin: 'https://www.linkedin.com/in/daveed-okechukwu/' },
]
