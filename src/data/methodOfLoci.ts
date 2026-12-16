export const methodOfLoci = {
  label: 'Why the Method of Loci works',
  headline: 'Your brain remembers places better than facts.',
  intro: 'The Method of Loci, also called a memory palace, links ideas to places along a familiar route. KeyPalace makes your exam keyboard that palace. Each key is a place to leave an idea and find it again.',
  path: 'Follow the letter keys from Q to W, E and R, then across each row.',
  cards: [
    {
      icon: 'place',
      title: 'Spatial memory',
      text: 'Place cells in the hippocampus help you map familiar spaces. A key’s position gives a fact a location you can revisit.',
    },
    {
      icon: 'image',
      title: 'Dual coding',
      text: 'Picture a parabola curving around Q. Pairing that image with the word “quadratic” gives you two ways to recall it.',
    },
    {
      icon: 'path',
      title: 'Ordered path',
      text: 'Trace Q, W, E, R and continue row by row. The fixed order of the keys helps you retrace a list or sequence.',
    },
    {
      icon: 'thought',
      title: 'Deep processing',
      text: 'Choosing a key and inventing your own connection makes you think about the idea. That’s active encoding.',
    },
  ],
  research: 'Backed by research',
  references: [
    {
      authors: 'Maguire et al. (2003)',
      journal: 'Nature Neuroscience',
      url: 'https://pubmed.ncbi.nlm.nih.gov/12483214/',
    },
    {
      authors: 'Dresler et al. (2017)',
      journal: 'Neuron',
      url: 'https://pubmed.ncbi.nlm.nih.gov/28279356/',
    },
  ],
  note: 'Works best for formulas, definitions, lists and sequences. It supports understanding, but doesn’t replace it.',
} as const
