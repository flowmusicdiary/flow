// Copia de Android (Auto Backup): guarda los datos de Flow en la cuenta de Google del móvil,
// pero sin las grabaciones, para no pasar del límite de 25 MB (si se pasa, la copia deja de hacerse).
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const FULL = `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
    <exclude domain="file" path="recordings/" />
</full-backup-content>
`;
const EXTRACTION = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup>
        <exclude domain="file" path="recordings/" />
    </cloud-backup>
    <device-transfer>
        <exclude domain="file" path="recordings/" />
    </device-transfer>
</data-extraction-rules>
`;

module.exports = function withBackupRules(config) {
  config = withDangerousMod(config, ['android', (cfg) => {
    const dir = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'flow_backup_rules.xml'), FULL);
    fs.writeFileSync(path.join(dir, 'flow_data_extraction_rules.xml'), EXTRACTION);
    return cfg;
  }]);
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application[0];
    app.$['android:allowBackup'] = 'true';
    app.$['android:fullBackupContent'] = '@xml/flow_backup_rules';
    app.$['android:dataExtractionRules'] = '@xml/flow_data_extraction_rules';
    return cfg;
  });
};
