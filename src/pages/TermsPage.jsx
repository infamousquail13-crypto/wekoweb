import React from "react";

export default function TermsPage() {
  return (
    <div className="space-y-4">
      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">Introduction</h3>
        <p className="text-gray-700">
          By registering in Wekolab, you agree to comply with our platform rules and policies.
          Please read these terms carefully before creating an account.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">Updates</h3>
        <p className="text-gray-700">
          We may update these terms occasionally to improve user experience and system security.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">Usage Rules</h3>
        <p className="text-gray-700">
          Users are expected to use the platform responsibly. Sharing accounts, circumventing
          security measures, or submitting fraudulent content is strictly prohibited.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">Privacy & Security</h3>
        <p className="text-gray-700">
          We value your privacy. All personal data will be handled in accordance with our
          privacy policy and relevant laws. Do not share sensitive information with other users.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">Acceptance</h3>
        <p className="text-gray-700">
          By checking the agreement box, you confirm that you have read and agree to these
          Terms and Conditions. Registration constitutes your acceptance of all terms.
        </p>
      </section>
    </div>
  );
}
