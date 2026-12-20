import React from 'react';
import { Download, Info, FileSpreadsheet, ShieldCheck } from 'lucide-react';
import { downloadCsvTemplate } from '../lib/csvParser';
import { SENTIMENT_NEGATION_NOTES } from '../lib/lexicons';

export const HelpPage: React.FC = () => {
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="font-display text-[20px] font-semibold tracking-[-0.015em] text-[#141517]">
          Aide et guide d’utilisation
        </h2>
        <p className="mt-1 text-[13.5px] text-[#6B7280]">
          Guide simple pour importer vos avis clients, lire vos indicateurs et partager vos rapports.
        </p>
      </div>

      {/* Academic Notice */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 flex items-start gap-3.5">
        <Info className="mt-0.5 h-5 w-5 text-[#2563EB] shrink-0" />
        <div className="text-[13.5px] leading-relaxed text-[#374151]">
          <strong className="text-[#141517]">Avertissement d’indépendance académique :</strong>{' '}
          ZARA Customer Intelligence est un projet académique indépendant d’analyse de l’expérience
          client. Cette application n’est pas affiliée à ZARA ni au groupe Inditex. Lorsqu’un jeu
          de données générique du secteur mode/retail est importé, il doit être déclaré comme{' '}
          <em>données sectorielles</em> et ne saurait être présenté comme des avis officiels ZARA.
        </div>
      </section>

      {/* Workflow */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
        <h3 className="font-display text-[15px] font-semibold text-[#141517]">
          Flux de travail recommandé
        </h3>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[13px]">
          {[
            { n: '01', t: 'Importation', d: 'Déposez votre fichier d’avis clients déjà préparé ou à préparer.' },
            { n: '02', t: 'Vérification', d: 'Contrôlez les avis répétés, les informations manquantes puis validez.' },
            { n: '03', t: 'Analyse', d: 'Lancez l’analyse complète en un clic sur vos avis validés.' },
            { n: '04', t: 'Résultats', d: 'Consultez les chiffres clés, les opinions clients et les scores par aspect.' },
            { n: '05', t: 'Recommandations', d: 'Exploitez le plan d’action priorisé et les opportunités positives.' },
            { n: '06', t: 'Rapports', d: 'Téléchargez vos synthèses prêtes à présenter en PDF, Excel ou CSV.' },
          ].map((step) => (
            <li key={step.n} className="rounded-lg bg-[#F9FAFB] border border-[#F3F4F6] p-4">
              <div className="font-mono text-[11.5px] font-semibold text-[#2563EB]">{step.n}</div>
              <div className="mt-1 font-semibold text-[#141517]">{step.t}</div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#6B7280]">{step.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* CSV Schema */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-[#141517]" />
            <h3 className="font-display text-[15px] font-semibold text-[#141517]">
              Informations reconnues dans votre fichier
            </h3>
          </div>
          <button
            onClick={downloadCsvTemplate}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Télécharger un modèle de fichier</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-[#F9FAFB] text-[#6B7280] border-b border-[#E5E7EB]">
              <tr>
                <th className="px-4 py-2 font-medium">Champ</th>
                <th className="px-4 py-2 font-medium">Obligatoire</th>
                <th className="px-4 py-2 font-medium">Exemples d’en-têtes reconnus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] text-[#374151]">
              <tr>
                <td className="px-4 py-2 font-medium text-[#111214]">Commentaire client</td>
                <td className="px-4 py-2 text-[#15803D] font-medium">Oui</td>
                <td className="px-4 py-2 font-mono text-[11.5px]">Review Text, review_text, commentaire, avis, feedback</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-[#111214]">Note numérique</td>
                <td className="px-4 py-2 text-[#6B7280]">Optionnel</td>
                <td className="px-4 py-2 font-mono text-[11.5px]">Rating, note, score, stars</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-[#111214]">Recommandation</td>
                <td className="px-4 py-2 text-[#6B7280]">Optionnel</td>
                <td className="px-4 py-2 font-mono text-[11.5px]">Recommended IND, recommended, recommande (1/0, oui/non)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-[#111214]">Département / Division / Catégorie</td>
                <td className="px-4 py-2 text-[#6B7280]">Optionnel</td>
                <td className="px-4 py-2 font-mono text-[11.5px]">Department Name, Division Name, Class Name</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-[#111214]">Détails produit &amp; client</td>
                <td className="px-4 py-2 text-[#6B7280]">Optionnel</td>
                <td className="px-4 py-2 font-mono text-[11.5px]">Positive Feedback Count, Age, Clothing ID, Title</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Methodology */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
          <h3 className="font-display text-[15px] font-semibold text-[#141517]">
            Transparence méthodologique et confidentialité
          </h3>
        </div>
        <p className="text-[13px] leading-relaxed text-[#4B5563]">
          <strong>Analyse des opinions clients :</strong> {SENTIMENT_NEGATION_NOTES.methodDescription} Les
          notes chiffrées et le contenu écrit des avis sont analysés de façon distincte pour plus de fiabilité.
        </p>
        <p className="text-[13px] leading-relaxed text-[#4B5563]">
          <strong>Confidentialité :</strong> Vos fichiers, vos analyses et vos rapports restent
          traités sur votre appareil et ne sont jamais transmis à un service externe.
        </p>
      </section>
    </div>
  );
};
