export interface SampleLessonMeta {
  id: string;
  shortLabel: string;
  grade: string;
  subject: string;
  title: string;
}

export const SAMPLE_LESSON_METAS: SampleLessonMeta[] = [
  {
    id: 'sample-biyoloji-9',
    shortLabel: '9. Biyoloji: Hücre',
    grade: '9. Sınıf',
    subject: 'Biyoloji',
    title: '9. Sınıf Biyoloji: Hücre ve Organeller',
  },
  {
    id: 'sample-fizik-10',
    shortLabel: '10. Fizik: Elektrik',
    grade: '10. Sınıf',
    subject: 'Fizik',
    title: '10. Sınıf Fizik: Elektrik Akımı ve Devreler',
  },
  {
    id: 'sample-tarih-11',
    shortLabel: '11. Tarih: Diplomasi',
    grade: '11. Sınıf',
    subject: 'Tarih',
    title: '11. Sınıf Tarih: 17-18. Yüzyılda Osmanlı Diplomasisi',
  },
];
