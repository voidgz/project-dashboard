export const money = (n: number) => 'Rp ' + n.toLocaleString('id-ID');
export const date = (d: Date | string) => new Date(d).toLocaleDateString('id-ID');
