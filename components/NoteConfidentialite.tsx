export default function NoteConfidentialite({ locale = "fr" }: { locale?: string }) {
  const en = locale === "en";
  return (
    <p className="form-confid">
      {en ? "We use this information only to answer you. " : "Ces renseignements servent uniquement à vous répondre. "}
      <a href={en ? "/en/confidentialite" : "/confidentialite"}>
        {en ? "Privacy policy" : "Politique de confidentialité"}
      </a>
    </p>
  );
}
