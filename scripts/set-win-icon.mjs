import fs from 'fs';
import * as ResEdit from 'resedit';
import * as PELibrary from 'pe-library';

const [exePath, icoPath] = process.argv.slice(2);
const exe = PELibrary.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
const res = PELibrary.NtExecutableResource.from(exe);
const ico = ResEdit.Data.IconFile.from(fs.readFileSync(icoPath));
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
const groupId = groups.length ? groups[0].id : 1;
const lang = groups.length ? groups[0].lang : 1033;
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, groupId, lang, ico.icons.map(i => i.data));
const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
if (vi) {
  vi.setStringValues({ lang: 1033, codepage: 1200 }, {
    ProductName: 'CiscoTyper',
    FileDescription: 'CiscoTyper',
    CompanyName: 'Rohit Yujra',
    OriginalFilename: 'CiscoTyper.exe',
    InternalName: 'CiscoTyper'
  });
  vi.setFileVersion(1, 1, 0, 0, 1033);
  vi.setProductVersion(1, 1, 0, 0, 1033);
  vi.outputToResourceEntries(res.entries);
}
res.outputResource(exe);
fs.writeFileSync(exePath, Buffer.from(exe.generate()));
console.log('icono aplicado a', exePath);
