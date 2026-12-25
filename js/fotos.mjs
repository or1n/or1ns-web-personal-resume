// Photos travel once per save: every version (copy) carries the same data URL, so the body sends a pool plus "foto:<n>" references.
const REF = /^foto:(\d+)$/;
const metFoto = (cv, foto) => ({ ...cv, inhoud: { ...cv.inhoud, persoon: { ...cv.inhoud.persoon, foto } } });

export function packFotos(cvs) {
  const fotos = [];
  const out = cvs.map((cv) => {
    const foto = cv?.inhoud?.persoon?.foto;
    if (!foto) return cv;
    let i = fotos.indexOf(foto);
    if (i < 0) i = fotos.push(foto) - 1;
    return metFoto(cv, `foto:${i}`);
  });
  return { cvs: out, fotos };
}

export function unpackFotos(cvs, fotos) {
  if (!Array.isArray(fotos)) return cvs;
  return cvs.map((cv) => {
    const m = typeof cv?.inhoud?.persoon?.foto === 'string' && REF.exec(cv.inhoud.persoon.foto);
    return m ? metFoto(cv, fotos[Number(m[1])] ?? null) : cv;
  });
}
