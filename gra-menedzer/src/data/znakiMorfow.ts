// Suwaki kształtu twarzy, które siatka portretu (glowa3d) ma zapisane odwrotnie niż opis w edytorze i model 3D: dodatnia wartość opuszczała kąciki ust, zwężała skronie i prostowała czoło.
// Skaner twarzy i zapisane twarze prawdziwych osób (data/twarzeRealne) liczone były na tej siatce, więc ich liczby dla tych trzech pól mają przeciwny znak — odwracane przy odczycie i na wyjściu skanera.
export const ODWROCONE_W_PORTRECIE: ReadonlySet<string> = new Set(["usta_kaciki", "skronie", "czolo_poch"]);
