const ATTESTATION_TYPES = [
   { id: 'inscription', label: 'Attestation d’inscription', fees: '3.200.000' },
   { id: 'reinscription', label: 'Attestation de réinscription', fees: '3.600.000' },
   { id: 'scolarite', label: 'Attestation de scolarité' },
   { id: 'finCycle', label: 'Attestation de fin de cycle' },
];

const pad = (value) => String(value).padStart(2, '0');

const formatFrenchDate = (value) => {
   if (!value) return '……/……/…………';
   const date = new Date(value);
   if (Number.isNaN(date.getTime())) return '……/……/…………';
   return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
};

const studentWords = (gender) => {
   const male = gender === 'M';
   return {
      born: male ? 'Né' : 'Née',
      student: male ? 'étudiant' : 'étudiante',
      enrolled: male ? 'inscrit' : 'inscrite',
      reenrolled: male ? 'réinscrit' : 'réinscrite',
   };
};

/** Modèle A4 d’une attestation, réutilisé en aperçu et en impression groupée. */
function AttestationDocument({
   record,
   type,
   issueDate,
   fees,
   parents,
   pv,
   studentRecords = [],
}) {
   const words = studentWords(record?.student?.gender);
   const fullName = record
      ? `${record.student?.firstName || ''} ${record.student?.lastName || ''}`
           .trim()
           .toUpperCase()
      : '';
   const program = record?.program?.name || 'FILIERE';
   const year = record?.academicYear?.label || 'ANNEE ACADEMIQUE';
   const level = record?.class?.level || 'CLASSE';
   const ina = record?.student?.ina || '…………………………';
   const matricule = record?.student?.matricule || '……………………';

   const renderBody = () => {
      if (!record) return null;

      if (type === 'inscription' || type === 'reinscription') {
         const isReinscription = type === 'reinscription';
         return (
            <>
               <p className="attestation-intro">
                  Je soussigné, <strong>SOUMAH Amadou</strong>, Coordinateur et
                  Gestionnaire Financier de l’École de Santé IPROFIC NELSON
                  MANDELA, atteste que
               </p>
               <p className="attestation-name">{fullName}</p>
               <p>
                  {words.born} le :{' '}
                  {formatFrenchDate(record.student?.dateOfBirth)} à{' '}
                  {record.student?.placeOfBirth || '……………………'} (Guinée)
               </p>
               <p>
                  Est {isReinscription ? words.reenrolled : words.enrolled} en
                  classe de : <strong>{level}</strong>
               </p>
               <p>Filière : {program}</p>
               <p>Identifiant nationale de l’Apprenant (INA) : {ina}</p>
               <p>Matricule interne : {matricule}</p>
               <p>
                  Depuis le{' '}
                  {formatFrenchDate(
                     record.administrativeInfo?.registrationDate
                  )}{' '}
                  pour l’année académique {year}
               </p>
               <p>La formation dispensée est d’une durée de 3 ans.</p>
               <p>Frais de Scolarité : {fees} GNF l’année</p>
            </>
         );
      }

      if (type === 'scolarite') {
         return (
            <>
               <p className="attestation-intro">
                  Je soussigné, <strong>SOUMAH Amadou</strong>, Coordinateur /
                  Gestionnaire Financier de l’École de Santé IPROFIC NELSON
                  MANDELA, atteste que
               </p>
               <p className="attestation-name">{fullName}</p>
               <p>
                  {words.born} le :{' '}
                  {formatFrenchDate(record.student?.dateOfBirth)} à{' '}
                  {record.student?.placeOfBirth || '……………………'} (Guinée)
               </p>
               <p>
                  A régulièrement suivi sa formation avec assiduité et
                  satisfaction au sein de notre établissement.
               </p>
               {studentRecords.length ? (
                  studentRecords.map((item) => (
                     <p key={item._id}>
                        La {item.class?.level || level} au titre de l’année
                        académique {item.academicYear?.label || year}
                     </p>
                  ))
               ) : (
                  <p>La {level} au titre de l’année académique {year}</p>
               )}
               <p>Filière : {program}</p>
               <p>
                  Au cours de son parcours, {words.student} a également accompli
                  trois (3) mois de stages cliniques au sein d’une structure
                  sanitaire partenaire.
               </p>
               <p>Identifiant nationale de l’Apprenant (INA) : {ina}</p>
               <p>Matricule interne : {matricule}</p>
            </>
         );
      }

      return (
         <>
            <p className="attestation-intro">LE CONSEIL DE L’INSTITUT</p>
            <p>
               DÉCERNE LA PRÉSENTE ATTESTATION DE FIN DE CYCLE À L’ÉLÈVE :
            </p>
            <p className="attestation-name">{fullName}</p>
            <p>
               {words.born} le :{' '}
               {formatFrenchDate(record.student?.dateOfBirth)} à{' '}
               {record.student?.placeOfBirth || '……………………'}
            </p>
            <p>Fils/fille de : {parents || '……………………………………..'}</p>
            <p>Filière : {program.toUpperCase()}</p>
            <p>Session : {year}</p>
            <p>
               INA : {ina} — PV : {pv || '………………………………………………'}
            </p>
            <p>
               Pour avoir validé avec succès les épreuves d’examen de fin de
               cycle {program}.
            </p>
         </>
      );
   };

   const renderSignatures = () => {
      if (type === 'finCycle') {
         return (
            <div className="attestation-signatures attestation-signatures-triple">
               <span>Le Coordinateur</span>
               <span>Le Chef de Filière</span>
               <span>Le Directeur des Etudes</span>
               <strong>M. Amadou SOUMAH</strong>
               <strong>Dr Papus DELAMOU</strong>
               <strong>Le Directeur des Etudes</strong>
            </div>
         );
      }
      return (
         <div className="attestation-signatures">
            <span>Le Coordinateur / Gestionnaire Financier</span>
            <strong>Amadou SOUMAH</strong>
         </div>
      );
   };

   return (
      <div className="panel result-panel print-document attestation-print-document">
         <div className="attestation-header">
            <img
               className="attestation-header-banner"
               src="/attestation-header.png"
               alt="En-tête IPROFIC Nelson Mandela"
            />
            <p className="attestation-contact-top">
               TEL : +224 624 39 81 28 / 621 52 05 19 / 624 63 80 99 — Mail :
               iproficmadela@gmail.com
            </p>
         </div>
         <h4 className="attestation-title">
            {ATTESTATION_TYPES.find((item) => item.id === type)?.label}
         </h4>
         <div className="attestation-body">{renderBody()}</div>
         <p className="attestation-closing">
            En foi de quoi, la présente attestation est délivrée pour servir et
            valoir ce que de droit.
         </p>
         <p className="attestation-date">Conakry, le {issueDate}</p>
         {renderSignatures()}
         <div className="attestation-footer-band">
            <p className="attestation-footer">
               Tel : +224 624 398 128 / 622 197 689 / 622 228 874 — Fb :
               iprofic — Mail : iproficmadela@gmail.com — Adresse : Sis à Matoto
               / Conakry
            </p>
         </div>
      </div>
   );
}

export { ATTESTATION_TYPES, AttestationDocument, formatFrenchDate };
