// The whole site's content. One section per column on the landing page; add a third to add Film.
// A section has projects: [...], or parts: [{ name, projects: [...] }] to show named groups one after another.
// film: the clip behind the word on the landing page: { loop: our own silent .mp4 address } or { vimeo: number }.
// still: the project's image. Either its Vimeo thumbnail (i.vimeocdn.com/video/<still>-d_640) or a full https address.
// To add a project, see README.md.
// The list order is the page order, set by the owner. Under each title: client, role – year (music videos: song – role – year). Every piece shows as a 4:5 tile.
// stats: totals shown beside a piece with clips, e.g. ['48M views', '2.1M likes'] (shown as "48M / total views").
// clips: up to five { loop, href }; the piece takes a whole row: the clips side by side, each linking to its href,
//   then the name, credit and totals on one line.
// draft: set it to true while a piece is being tried out; it shows in the preview, and promote.sh refuses to go live.
// vertical: true for 9:16 work (only used to load the right image size).
const vertical = true;

export const sections = [
  {
    id: 'sports', name: 'Sports', film: { loop: 'https://353hockey.github.io/studio353-homepage/images/boston-university-hockey-landing.mp4' },
    projects: [
      { title: 'Montréal Canadiens', client: 'National Hockey League', role: 'Editor', year: 2025, still: '2157960198-f7b15d75042b4dea50f22173763cc6818e54212950cae9b2738144748d179429', vertical, loop: 'https://353hockey.github.io/studio353-homepage/images/montreal-canadiens-loop.mp4', href: 'https://www.instagram.com/p/DIuHXd5R4kL/?hl=en' },
      { title: 'Boston University Hockey', client: 'BU Men’s Hockey', role: 'Editor, Producer', year: 2026, still: 'https://353hockey.github.io/studio353-homepage/images/boston-university-hockey-2.jpg', loop: 'https://353hockey.github.io/studio353-homepage/images/boston-university-hockey-loop-2.mp4', href: 'https://vimeo.com/1251476486' },
      { title: 'Lane Hutson', client: 'Quartexx Hockey', role: 'Editor', year: 2026, still: '2162881538-b7c6cc5e28b7c2865dffc1a7485d0508c05fdeb19b94ae5f45cf54b3de598bf0', vertical, loop: 'https://353hockey.github.io/studio353-homepage/images/lane-hutson-2026-loop.mp4', href: 'https://www.instagram.com/reels/DYk-JjvhBCS/' },
      { title: 'Jacob Fowler', client: 'Quartexx Hockey', role: 'Editor', year: 2025, still: 'https://353hockey.github.io/studio353-homepage/images/jacob-fowler.jpg', vertical, loop: 'https://353hockey.github.io/studio353-homepage/images/jacob-fowler-loop.mp4', href: 'https://www.instagram.com/reel/DSpvDtTAJSd/' },
      { title: 'Carter Meyer', client: 'BU Men’s Hockey', role: 'Editor, DP', year: 2025, still: '2157945583-81e5277705dda6c7916b3a576a1c360206f4036827fb3f92b424cc46dfc1db90', loop: 'https://353hockey.github.io/studio353-homepage/images/carter-meyer-loop.mp4', href: 'https://www.instagram.com/p/DNG1DGLuJoq/' },
      { title: 'The Closer', client: 'Wareham Gatemen', role: 'DP, Director, Editor', year: 2024, still: '2157952634-3a466803b2105adbea8b49e23cf4a6fd30f02ff01660a402e23fde94145789d1', loop: 'https://353hockey.github.io/studio353-homepage/images/the-closer-loop.mp4', href: 'https://www.instagram.com/p/C8mqYJDOoAm/?hl=en' },
      { title: 'Cole Hutson', client: 'BU Men’s Hockey', role: 'Director, DP, Editor', year: 2025, still: '2157941355-604bc38692fb094e96d1efb274fbb47865b5dadfb6048d47224b7b57f02e288b', loop: 'https://353hockey.github.io/studio353-homepage/images/cole-hutson-loop.mp4', href: 'https://youtu.be/sKd_z9JtFqY' },
      { title: 'Alex Newhook', client: 'National Hockey League', role: 'Editor', year: 2026, still: '2157968048-d943186ecc091c993760b9d0303ecc2a55af9f177e05cf4c893b6f7e6a2d2542', vertical, loop: 'https://353hockey.github.io/studio353-homepage/images/alex-newhook-loop.mp4', href: 'https://x.com/NHL/status/2054287295663026546?s=20' },
      { title: 'Boston Celtics', client: 'Nash Pictures', role: 'Editor', year: 2024, still: '2157972545-1a3780dd3face50ed9d677390c9301a318edc31069fab1d58dad2ca574302871', loop: 'https://353hockey.github.io/studio353-homepage/images/boston-celtics-loop-2.mp4', href: 'https://www.instagram.com/reel/C8MX-_9uyzg/' },
      { title: 'Lane Hutson', client: 'Quartexx Hockey', role: 'Editor', year: 2025, still: '2157745879-e41fb269abf6721addf275d3df8bebb83745e8cb1aaec117a4817ccdf052d9af', vertical, loop: 'https://353hockey.github.io/studio353-homepage/images/lane-hutson-2025-loop.mp4', href: 'https://www.instagram.com/p/DPw3BBLkQNu/' },
      { title: 'When the Lights Go Out', client: 'Wareham Gatemen', role: 'Director, DP, Editor', year: 2024, still: '2157971107-a1cb3b8f8fb698e9052b6e5fb23c57909a3e3e2be92b4568bb6af7a0558d3475', loop: 'https://353hockey.github.io/studio353-homepage/images/when-the-lights-go-out-loop.mp4', href: 'https://www.instagram.com/reels/C9huXBfOy81/' },
      { title: 'Mike Matheson', client: 'Quartexx Hockey', role: 'Editor', year: 2025, still: 'https://353hockey.github.io/studio353-homepage/images/mike-matheson.jpg', vertical, loop: 'https://353hockey.github.io/studio353-homepage/images/mike-matheson-loop.mp4', href: 'https://www.instagram.com/reel/DXSXwfaksqo/' },
    ],
  },
  {
    id: 'music', name: 'Music', film: { loop: 'https://353hockey.github.io/studio353-homepage/images/music-landing.mp4' },
    // Three parts, each its own grid, in this order.
    parts: [
      { name: 'Short Form', projects: [
        { title: 'Chance Emerson', client: '', role: 'Director, DP, Editor', year: 2026,
          stats: ['1.5M+ views', '130K likes'],
          clips: [
            { loop: 'https://353hockey.github.io/studio353-homepage/images/chance-emerson-main.mp4', href: 'https://drive.google.com/file/d/1yQXJ8JhwQu_cAcOkLpcNd2Cmz9ppSVQ6/view?usp=sharing' },
            { loop: 'https://353hockey.github.io/studio353-homepage/images/chance-emerson-2.mp4', href: 'https://www.tiktok.com/@chance__emerson/video/7703615972086762783' },
            { loop: 'https://353hockey.github.io/studio353-homepage/images/chance-emerson-3.mp4', href: 'https://www.tiktok.com/@chance__emerson/video/7706978959753301278' },
            { loop: 'https://353hockey.github.io/studio353-homepage/images/chance-emerson-4.mp4', href: 'https://www.instagram.com/reel/DgGjv6Qv-Po/' },
            { loop: 'https://353hockey.github.io/studio353-homepage/images/chance-emerson-5.mp4', href: 'https://www.instagram.com/reel/De2meNopTdg/' },
          ] },
      ] },
      { name: 'Music Videos', projects: [
        { title: 'Izzy MacArthur', song: 'Airline Tickets', role: 'Director, DP, Producer, Editor', year: 2026, still: 'https://353hockey.github.io/studio353-homepage/images/izzy-macarthur-airline-tickets.jpg', loop: 'https://353hockey.github.io/studio353-homepage/images/izzy-macarthur-airline-tickets.mp4', href: 'https://drive.google.com/file/d/15V5P-ZJQCHLfVIJj9EI3rFsBfKlo6Pw8/view' },
        { title: 'Ken L’Amour', song: 'I Have Questions', role: 'Director, DP, Producer, Editor', year: 2026, still: 'https://353hockey.github.io/studio353-homepage/images/ken-lamour-i-have-questions.jpg', loop: 'https://353hockey.github.io/studio353-homepage/images/ken-lamour-loop.mp4', href: 'https://www.youtube.com/watch?v=QxVekb9LenA' },
      ] },
      { name: 'Concert Videography', projects: [
        { title: 'Fritzleschats', client: 'Pet Sounds Music Festival', role: '', year: 2026, still: 'https://353hockey.github.io/studio353-homepage/images/fritzleschats.jpg', loop: 'https://353hockey.github.io/studio353-homepage/images/fritzleschats.mp4', href: 'https://www.instagram.com/p/DduRmCEtygI/' },
        { title: 'Chance Emerson', client: 'Taiwanese Waves Music Festival', role: '', year: 2026, still: 'https://353hockey.github.io/studio353-homepage/images/chance-emerson-taiwanese-waves.jpg', loop: 'https://353hockey.github.io/studio353-homepage/images/chance-emerson-taiwanese-waves.mp4', href: 'https://www.instagram.com/p/DcPSEPDGYDS/?img_index=1' },
      ] },
    ],
  },
];
