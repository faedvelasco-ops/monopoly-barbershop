/**
 * Academic credits footer (CUCEI "Práctica 8"). Shown only in the deployment
 * built with NEXT_PUBLIC_ACADEMIC_FOOTER=1, so the client's production site
 * never displays student data (D-019).
 *
 * Real data provided by the student (28/11/2026).
 * The logo is a cropped copy of public/icons/cucei.svg (A4 canvas → tight viewBox).
 */
export const academicConfig = {
  // NEXT_PUBLIC_* must be referenced literally so Next.js can inline it.
  enabled: process.env.NEXT_PUBLIC_ACADEMIC_FOOTER === "1",
  isPlaceholder: false,
  student: "Faed Federico Velasco Mero",
  subject: "Desarrollo de Aplicaciones Web en la Nube y Móvil",
  professor: "Zeus Emanuel Gutierrez Cobian",
  calendar: "Noviembre 2026",
  logo: { src: "/cucei-logo.svg", width: 612, height: 1044 } as { src: string; width: number; height: number } | null,
};
