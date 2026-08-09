// Timeline reference data for the "About" panel.
// `status: 'confirmed'` = reported by mainstream outlets / verifiable public record.
// `status: 'rumor'` = fan speculation or unverified reports, shown with a clear label.

const TIMELINE = [
  { year: '2005–2009', status: 'confirmed', title: 'Early ghostwriting years',
    text: 'Before releasing music under his own name, Ocean relocated to Los Angeles and worked as a ghostwriter for other artists while part of the Odd Future collective.' },

  { year: '2011', status: 'confirmed', title: 'Nostalgia, Ultra',
    text: 'Self-released mixtape that first drew wide critical attention, built partly around interpolations of other artists\' instrumentals.' },

  { year: '2012', status: 'confirmed', title: 'channel ORANGE',
    text: 'Debut studio album released July 2012. Ocean also published a personal essay ahead of release describing a same-sex relationship, a rare and widely discussed moment for a major R&B artist at the time.' },

  { year: '2013', status: 'confirmed', title: 'Grammy wins',
    text: 'channel ORANGE won Best Urban Contemporary Album at the 55th Grammy Awards; the album was also nominated for Album of the Year.' },

  { year: '2016', status: 'confirmed', title: 'Endless & Blonde',
    text: 'Released the visual album Endless on August 19, fulfilling his Def Jam contract, followed by Blonde independently one day later. Also began publishing the Boys Don\'t Cry magazine alongside the release.' },

  { year: '2017', status: 'confirmed', title: 'Blonded Radio',
    text: 'Launched Blonded Radio, a recurring show on Apple Music\'s Beats 1, and released standalone singles including "Chanel" and "Biking".' },

  { year: '2019–2020', status: 'confirmed', title: 'PrEP+ and loosies',
    text: 'Held small club nights under the PrEP+ banner and released a handful of standalone tracks, including "DHL," "In My Room," and "Cayendo," without a follow-up studio album.' },

  { year: '2020', status: 'confirmed', title: 'Homer launched; family loss',
    text: 'Launched Homer, a fine jewelry brand, the same year his younger brother Ryan Breaux died in a car accident — a loss Ocean has referenced publicly only rarely.' },

  { year: '2023', status: 'confirmed', title: 'Coachella headline set',
    text: 'Headlined Coachella\'s first weekend with a re-staged, non-chronological set that divided critics and fans; he withdrew from the second weekend citing a leg injury.' },

  { year: '2023–2024', status: 'confirmed', title: 'Vinyl reissues',
    text: 'Channel Orange and Blonde received official vinyl reissues through his Blonded store, alongside continued Homer jewelry drops.' },

  { year: '2025', status: 'confirmed', title: 'First directorial project',
    text: 'Reported to be filming his directorial debut in Mexico City, with Alien: Romulus actor David Jonsson attached to star.' },

  { year: 'Mar 2026', status: 'confirmed', title: '"Nights" goes viral',
    text: 'The Blonde deep cut "Nights" unexpectedly resurged online, pushing both Blonde and channel ORANGE back up several Billboard charts nearly a decade after release.' },

  { year: 'Apr 2026', status: 'confirmed', title: 'New Blonded merch',
    text: 'Released new apparel through his Blonded website alongside the existing Channel Orange and Blonde vinyl reissues — no music announcement accompanied it.' },

  { year: 'May 2026', status: 'confirmed', title: 'Tokyo sighting',
    text: 'Photographed by a fan walking through a Tokyo shopping district, one of very few public sightings reported since his 2023 Coachella appearance.' },

  { year: 'Aug 2026', status: 'confirmed', title: 'Blonde turns 10',
    text: 'Blonde reaches its tenth anniversary, a milestone widely cited as fueling renewed public interest and speculation.' },

  { year: '2026', status: 'rumor', title: 'New album speculation ("Kiki Boy")',
    text: 'Unverified fan theories — tied to a private Instagram account, unconfirmed studio folder names, and billboard sightings near Coachella — speculate about a third studio album. None of this has been confirmed by Ocean or his team as of mid-2026.' },
  { year: '2026', status: 'rumor', title: 'Unreleased collaboration claims',
    text: 'Reports of a shelved 2019 album ("Look At Us, We\'re In Love") and other unreleased-collaboration rumors circulate periodically; Ocean has personally denied at least one version of this story.' },
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = TIMELINE;
}
