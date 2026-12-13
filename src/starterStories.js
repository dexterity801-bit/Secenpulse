export const img = (id, w = 800) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format`

export const stories = [
  {
    id: 1,
    category: 'Music',
    title: 'African music continues to command attention across the global stage',
    excerpt: 'A new generation of African artists is taking local sounds to audiences around the world.',
    photo: '1501386761578-eac5c94b800a',
    author: 'ScenePulse Editorial',
    date: 'December 13, 2026',
    mins: 5,
    paragraphs: [
      'African music continues to attract attention from audiences around the world. From contemporary Afrobeats to traditional sounds and emerging musical styles, artists across the continent are creating a cultural movement that reaches far beyond their home countries.',
      'Nigeria, Ghana, South Africa and other African music markets continue to produce artists, producers and creative professionals who are contributing to the global entertainment conversation.',
      'Digital streaming platforms and social media have also made it easier for new artists to reach listeners internationally. A song can now travel across countries and introduce audiences to new sounds and cultures.',
      'As the industry continues to evolve, collaboration, creativity and investment will play important roles in shaping the next chapter of African music.',
    ],
  },
  {
    id: 2,
    category: 'Celebrity',
    title: 'Inside the changing world of celebrity influence',
    excerpt: 'Fame, personal branding and social media are changing the way public figures connect with audiences.',
    photo: '1534528741775-53994a69daeb',
    author: 'Entertainment Desk',
    date: 'December 13, 2026',
    mins: 4,
    paragraphs: [
      'Celebrity influence is changing as audiences increasingly connect with public figures through digital platforms.',
      'Social media has created new opportunities for entertainers to communicate directly with their followers, share creative projects and build personal brands.',
      'This changing relationship between celebrities and audiences continues to influence entertainment, marketing and popular culture.',
    ],
  },
  {
    id: 3,
    category: 'Movies',
    title: 'The stories shaping the future of African cinema',
    excerpt: 'Filmmakers are finding fresh ways to tell stories that travel beyond borders.',
    photo: '1489599849927-2ee91cede3ba',
    author: 'Film Desk',
    date: 'December 13, 2026',
    mins: 6,
    paragraphs: [
      'African cinema continues to develop through new storytelling approaches, emerging filmmakers and changing audience expectations.',
      'Across the continent, filmmakers are exploring stories that reflect local experiences while connecting with international audiences.',
      'The future of African cinema will depend on creativity, distribution, investment and opportunities for new voices.',
    ],
  },
  {
    id: 4,
    category: 'Lifestyle',
    title: 'The new creative lifestyle influencing a generation',
    excerpt: 'Fashion, travel and culture are creating new conversations across the continent.',
    photo: '1529139574466-a303027c1d8b',
    author: 'Lifestyle Desk',
    date: 'December 13, 2026',
    mins: 3,
    paragraphs: [
      'Fashion, travel, technology and creative expression are influencing the lifestyles of a new generation.',
      'Digital communities have made it easier for people to discover new ideas, styles and cultural movements.',
      'These influences continue to shape how people express themselves and connect with the wider world.',
    ],
  },
  {
    id: 5,
    category: 'Viral',
    title: 'Why internet culture moves faster than ever',
    excerpt: 'From viral moments to online communities, digital culture is changing entertainment.',
    photo: '1516321318423-f06f85e504b3',
    author: 'Digital Desk',
    date: 'December 13, 2026',
    mins: 4,
    paragraphs: [
      'Internet culture has become a major part of modern entertainment. Online conversations can turn an ordinary moment into a global talking point.',
      'Creators, audiences and digital communities all contribute to the speed at which trends spread.',
      'Understanding internet culture has become increasingly important for entertainers, brands and media organisations.',
    ],
  },
  {
    id: 6,
    category: 'Music',
    title: 'The sounds and collaborations getting people talking',
    excerpt: 'Music collaborations are bringing different audiences and creative styles together.',
    photo: '1516280440614-37939bbacd81',
    author: 'Music Desk',
    date: 'December 13, 2026',
    mins: 5,
    paragraphs: [
      'Music collaborations bring artists together and introduce audiences to different creative styles.',
      'Across Africa and beyond, collaborations continue to create opportunities for cultural exchange and new musical experiences.',
      'The right creative partnership can introduce an artist to an entirely new audience.',
    ],
  },
]

export const articles = Object.fromEntries(
  stories.map((s) => [s.id, { ...s, image: img(s.photo, 1400) }])
)