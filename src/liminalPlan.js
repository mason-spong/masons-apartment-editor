// Cell IDs run west to east in rows of five. Rows get deeper toward -Z.
// One floor below can fold back into the previous floor before the next
// district is accessible. All portals are reciprocal, even on false loops.
const plan = [
  '00--01--02--03  04',
  '    |       |   | ',
  '05--06--07  08--09',
  '|               | ',
  '10--11--12--13--14',
  '|   |   |         ',
  '15  16--17  18--19',
  '|   |   |       | ',
  '20--21--22--23--24',
  '                | ',
  '25--26--27--28  29',
  '|       |       | ',
  '30  31  32--33  34',
  '|   |       |   | ',
  '35--36--37  38--39',
]
export function connected(row, col, dx, dz) {
  return dx ? plan[2 * row][(col + 2) * 4 + dx * 2] === '-' : plan[2 * row - dz]?.[(col + 2) * 4] === '|'
}
