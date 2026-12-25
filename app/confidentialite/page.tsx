import type { Metadata } from "next";
import RetirerConsentement from "@/components/RetirerConsentement";
import { getLocale } from "@/lib/getLocale";
import { pageMeta } from "@/lib/seo";
import { CONTACT } from "@/lib/social";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return locale === "en"
    ? pageMeta("/confidentialite", locale, "Privacy policy · Reeby Auto", "How Reeby Auto collects, uses and protects your personal information.")
    : pageMeta("/confidentialite", locale, "Politique de confidentialité · Reeby Auto", "Comment Reeby Auto recueille, utilise et protège vos renseignements personnels.");
}

const TEXTE = {
  fr: {
    titre: "Politique de confidentialité",
    sections: [
      ["Responsable", `Jonni Langlois est responsable de la protection des renseignements personnels chez Reeby Auto. Courriel : ${CONTACT.courriel} · Téléphone : ${CONTACT.telAffiche}.`],
      ["Ce que nous recueillons", "Ce que vous inscrivez dans nos formulaires : nom, courriel, téléphone, renseignements sur un véhicule, montant d'une offre et message."],
      ["Pourquoi", "Pour répondre à votre demande, vous mettre en relation au sujet d'un véhicule et assurer le suivi. Nous ne vendons pas vos renseignements."],
      ["Partage et lieu de conservation", "Nos fournisseurs techniques les traitent pour nous : base de données Supabase (Canada), hébergement Vercel et envoi de courriels Resend, qui peuvent traiter des données hors du Québec, notamment aux États-Unis."],
      ["Témoins et mesure d'audience", "Un témoin retient votre langue. La mesure d'audience Google Analytics est désactivée par défaut et ne démarre qu'avec votre accord, que vous pouvez retirer ci-dessous."],
      ["Conservation", "Nous gardons vos renseignements le temps nécessaire pour traiter votre demande et respecter nos obligations, puis nous les détruisons."],
      ["Vos droits", "Vous pouvez demander à consulter, corriger ou supprimer vos renseignements, ou retirer votre consentement, en écrivant au responsable. Vous pouvez aussi porter plainte à la Commission d'accès à l'information du Québec."],
    ],
    bouton: "Changer mon choix de témoins",
  },
  en: {
    titre: "Privacy policy",
    sections: [
      ["Person in charge", `Jonni Langlois is in charge of the protection of personal information at Reeby Auto. Email: ${CONTACT.courriel} · Phone: ${CONTACT.telAffiche}.`],
      ["What we collect", "What you enter in our forms: name, email, phone, vehicle details, offer amount and message."],
      ["Why", "To answer your request, connect you about a vehicle and follow up. We do not sell your information."],
      ["Sharing and storage", "Our technical providers process it for us: Supabase database (Canada), Vercel hosting and Resend email delivery, which may process data outside Quebec, including in the United States."],
      ["Cookies and analytics", "A cookie remembers your language. Google Analytics is off by default and starts only with your consent, which you can withdraw below."],
      ["Retention", "We keep your information as long as needed to handle your request and meet our obligations, then destroy it."],
      ["Your rights", "You may ask to see, correct or delete your information, or withdraw consent, by writing to the person in charge. You may also file a complaint with Quebec's Commission d'accès à l'information."],
    ],
    bouton: "Change my cookie choice",
  },
};

export default async function Confidentialite() {
  const x = TEXTE[await getLocale()];
  return (
    <div className="contenu page">
      <header className="page-tete">
        <h1 className="page-titre display">{x.titre}</h1>
      </header>
      <div className="prose politique">
        {x.sections.map(([h, p]) => (
          <section key={h}>
            <h2>{h}</h2>
            <p>{p}</p>
          </section>
        ))}
        <RetirerConsentement label={x.bouton} />
      </div>
    </div>
  );
}
