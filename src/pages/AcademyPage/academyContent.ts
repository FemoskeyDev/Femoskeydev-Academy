import type { CSSProperties } from 'react'
import { siteConfig } from '../../data/siteConfig'

const image = (name: string) => `/images/academy/${name}.webp`

/** The community's WhatsApp invite. */
export const joinUrl = siteConfig.communityUrl

/** Each card colour, and the deep version it turns into in the dark look. */
const night: Record<string, string> = { '#e3d6fa': '#2b2342', '#ffdcc7': '#3b251a', '#d3dfff': '#1c2848', '#ffe9a8': '#3f2d0a', '#c8fdce': '#12301f' }
export const tint = (colour: string) => ({ '--day': colour, '--night': night[colour] }) as CSSProperties

export type Path = {
  id: string
  name: string
  field: string
  summary: string
  mascot: string
  move?: string
  colour: string
  opening: string
  story: string
  learn: string[]
  forYou: string
}

/** The four paths: the cards on the page, and what each one opens up to. */
export const paths: Path[] = [
  {
    id: 'interfaces', name: 'Interfaces', field: 'UI, UX and product design', colour: '#e3d6fa', mascot: image('lilac-43-detective'),
    summary: 'Learn how people think, then design apps and websites that feel easy to use.',
    opening: 'Every app you love started as a simple sketch.',
    story: 'Interfaces are the screens people tap and scroll every day. Here you learn how people think, then design apps and websites that feel easy to use.',
    learn: ['How people think, and where they get stuck', 'Sketching an idea before you design it', 'Using layout, colour and type to guide the eye', 'Turning your screens into something people can click'],
    forYou: 'You notice when an app feels confusing, and you want to fix it.',
  },
  {
    id: 'pixels', name: 'Pixels', field: 'Graphic design', colour: '#ffdcc7', mascot: image('peach-41-artist'),
    summary: 'Learn colour, type and layout, then make posters and brands people stop for.',
    opening: 'Good design makes people stop scrolling.',
    story: 'This is graphic design. Here you learn how colour, type and layout work together, then use them to make posters and brands people remember.',
    learn: ['Choosing colours that belong together', 'Making words easy to read and fun to look at', 'Building a layout with one clear message', 'Making a brand feel like one family'],
    forYou: 'You save beautiful posters and wonder how they were made.',
  },
  {
    id: 'codes', name: 'Codes', field: 'Development', colour: '#d3dfff', mascot: image('blue-42-coder'), move: 'nod',
    summary: 'Learn to code from the first line, then turn your ideas into things that work.',
    opening: 'It all starts with one line.',
    story: 'Code is how an idea becomes something people can use. Here you start from the very first line, then build up to things that really work.',
    learn: ['Reading and writing your first lines', 'Building a web page from nothing', 'Making it work on a phone and a laptop', 'Finding what is broken and fixing it'],
    forYou: 'You like solving puzzles and seeing things come alive.',
  },
  {
    id: 'no-code', name: 'No-code', field: 'Visual building tools', colour: '#ffe9a8', mascot: image('yellow-25-big-idea'), move: 'bounce',
    summary: 'Build real websites with visual tools. No code needed.',
    opening: 'Build a real website without writing code.',
    story: 'No-code tools let you put a website together piece by piece and watch it take shape. Here you learn to go from an idea to a site people can visit.',
    learn: ['Planning your pages before you build', 'Putting sections together by eye', 'Making it look good on every screen', 'Putting your website online'],
    forYou: 'You have an idea and want to see it live.',
  },
]

export const steps = [
  { title: 'Learn the basics', text: 'Start with the ideas, tools and habits every creative needs.', mascot: image('green-21-nerdy'), move: undefined },
  { title: 'Build real projects', text: 'Use what you learn on work you would be proud to show.', mascot: image('green-45-full-of-ideas'), move: 'wonder' },
  { title: 'Grow with people', text: 'Get feedback, find your confidence and take the next step.', mascot: image('green-49-winner'), move: 'bounce' },
]

export const chat = [
  { colour: '#ffdcc7', mascot: image('peach-41-artist'), text: 'I finished my first poster!' },
  { colour: '#d3dfff', mascot: image('blue-21-nerdy'), text: 'Show us, show us!' },
  { colour: '#e3d6fa', mascot: image('lilac-22-cool'), text: 'Those colours are so good.' },
  { colour: '#ffe9a8', mascot: image('yellow-03-wink'), text: 'Wait, teach me how?' },
  { colour: '#c8fdce', mascot: image('green-11-excited'), text: 'Look at you go. What’s next?' },
]

export const questions = [
  { question: 'Do I need any experience?', answer: 'No. You can start with no design knowledge at all. You begin with the basics and learn by making things.' },
  { question: 'Who is the Academy for?', answer: 'Anyone who wants to create. Some people are starting from zero, and others want to get better at what they already do.' },
  { question: 'Which path should I choose?', answer: 'Start with the one that excites you most. You can always try another.' },
  { question: 'How does mentorship work?', answer: 'You talk to someone who has done it before. They give you honest feedback on your work and help you see what to do next.' },
  { question: 'How do I join the community?', answer: 'Tap “Join the community” and say hi. It’s a WhatsApp group.' },
]

/** Where a mascot stands: its picture's size, left edge and bottom edge, in the units of the stage it's on. */
type Spot = [size: number, left: number, bottom: number]
export type Friend = { id: string; name: string; face: string; reaction: string; says: string; desktop: Spot; mobile: Spot; side?: 'left' }

/** The hero's huddle, back to front. */
export const crew: Friend[] = [
  { id: 'peach', name: 'the peach one', face: image('peach-41-artist-plain'), reaction: image('peach-20-celebrating'), says: 'Woohoo!', desktop: [440, -114, -133], mobile: [220, -9, 99] },
  { id: 'yellow', name: 'the yellow one', face: image('yellow-03-wink'), reaction: image('yellow-11-excited'), says: 'You came!', desktop: [440, 1104, -133], mobile: [220, 179, 99], side: 'left' },
  { id: 'blue', name: 'the blue one', face: image('blue-21-nerdy'), reaction: image('blue-42-coder'), says: 'Let’s build!', desktop: [560, 78, -159], mobile: [260, -72, -26] },
  { id: 'lilac', name: 'the lilac one', face: image('lilac-22-cool'), reaction: image('lilac-08-starstruck'), says: 'Oh, wow.', desktop: [560, 790, -159], mobile: [260, 200, -26], side: 'left' },
  { id: 'green', name: 'the green one', face: image('green-11-excited'), reaction: image('green-02-laughing'), says: 'That tickles!', desktop: [740, 340, -215], mobile: [330, 26, -129] },
]

/** The same five, asleep in the footer. Tap one and it wakes up for a moment. */
export const sleepers: Friend[] = [
  { id: 'blue', name: 'the blue one', face: image('blue-07-proud'), reaction: image('blue-21-nerdy'), says: 'I’m up!', desktop: [300, 292, -48], mobile: [200, -41, 83] },
  { id: 'yellow', name: 'the yellow one', face: image('yellow-27-bored'), reaction: image('yellow-03-wink'), says: 'Me too.', desktop: [300, 1112, -48], mobile: [200, 219, 83], side: 'left' },
  { id: 'green', name: 'the green one', face: image('green-33-sleeping'), reaction: image('green-11-excited'), says: 'You’re here!', desktop: [390, 534, -64], mobile: [230, 52, 87] },
  { id: 'peach', name: 'the peach one', face: image('peach-12-sleepy'), reaction: image('peach-41-artist-plain'), says: 'Morning?', desktop: [300, 36, -48], mobile: [200, 9, -29] },
  { id: 'lilac', name: 'the lilac one', face: image('lilac-24-listening'), reaction: image('lilac-22-cool'), says: 'Shh, my song.', desktop: [300, 862, -48], mobile: [200, 169, -29], side: 'left' },
]
