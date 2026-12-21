import { Education, Medal } from '../../data/data.types'

export const education: Education[] = [
  // {
  //   institution: 'Online Learning - Coursera',
  //   degree: 'IBM AI Engineering Professional Certificate',
  //   period: 'Jan 2026 - Present',
  //   link: 'https://www.coursera.org/professional-certificates/ai-engineer',
  //   description: [
  //     'A course about modern AI and ML models, and their uses. Including their fundamentals, the theory behind different ML models, and hands on experience using models to solve real-world problems',
  //     'Includes topics such as Neural Networks, CNN, RAG, GANs, Generative AI, Transformers, and more',
  //     'Taught using Python, TensorFlow, PyTorch, Keras, and other popular AI/ML tools and libraries',
  //   ],
  // },
  {
    institution: 'University of the Witwatersrand',
    degree: 'Bachelor of Science in Information Engineering - BSc (Eng)',
    period: '2021 - 2024',
    link: 'https://www.wits.ac.za/course-finder/undergraduate/ebe/information-engineering/',
    funNote: "Four years, many nightmares, and more all-nighters than I'd like to admit.",
    description: [
      'Bachelor and Honours in Information Engineering with a focus on Computer Science',
      'Includes modules on Data Structures and Algorithms, Machine Learning, Software Engineering, Cybersecurity, Signals and Systems, and more',
    ],
    achievements: [
      { label: 'Graduated with Distinction', medal: Medal.gold },
      { label: 'Top 5 in Information Engineering', medal: Medal.gold },
      {
        label: 'Entrostat Prize winner for the best Software Development III project',
        medal: Medal.silver,
      },
      { label: 'Isazi Award for the top 5 Information Engineers', medal: Medal.silver },
      { label: 'Entelect Award for the top Software Development III student', medal: Medal.silver },
    ],
  },
  {
    institution: 'King David Victory Park High School',
    degree: 'IEB National Senior Certificate (NSC)',
    period: '2016 - 2020',
    link: 'https://kingdavid.org.za/high-school-victory-park/',
    funNote:
      'Took AP Maths as an extra subject for fun, which says a lot about what I think fun is.',
    description: [
      'Completed high school, taking AP Mathematics as an additional subject, and Information Technology (IT), Geography, and Afrikaans as electives',
      'Achieved distinctions in all of my subjects',
    ],
    achievements: [
      { label: '8 Subject Distinctions', medal: Medal.gold },
      { label: 'Top 1% in Information Technology Nationally', medal: Medal.gold },
      { label: 'Top 1% in Physical Sciences Nationally', medal: Medal.gold },
      { label: 'IEB Commendable List for Academic Excellence', medal: Medal.silver },
      { label: 'Final average of over 90%', medal: Medal.silver },
    ],
  },
]
