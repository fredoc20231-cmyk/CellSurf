import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HelpCircle, MessageSquare, AlertCircle, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContactForm } from "@/components/ContactForm";
import { useState } from "react";

export default function Help() {
  const [showContactForm, setShowContactForm] = useState(false);
  const faqs = [
    {
      q: "How do I search for targets?",
      a: "Use the search bar on the home page or Database tab. You can search by gene name (e.g., 'MUC16') or protein name. Results are filtered in real-time as you type.",
    },
    {
      q: "What is the Priority Score?",
      a: "The Priority Score (0-10) indicates the potential of a target as a drug candidate based on membrane localization, expression data, druggability, and cancer relevance.",
    },
    {
      q: "How is druggability determined?",
      a: "Druggability scores combine factors like protein structure, known binding sites, tissue specificity, and existing clinical drugs targeting similar proteins.",
    },
    {
      q: "What do the membrane evidence levels mean?",
      a: "Very High: Strong experimental evidence for cell surface localization. High: Good evidence from multiple sources. Medium: Some evidence but needs validation. Low: Limited evidence.",
    },
    {
      q: "How is cancer relevance calculated?",
      a: "Based on TCGA data showing differential expression in cancer tissues, clinical significance, and associations with specific cancer types like ovarian cancer.",
    },
    {
      q: "Can I export the data?",
      a: "Data export features are coming soon. Currently, you can view and analyze all targets in the Database and Analytics sections.",
    },
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-slate-950">
        {/* Header */}
        <div className="border-b bg-white dark:bg-slate-900">
          <div className="mx-auto max-w-6xl px-4 py-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-950">
                <HelpCircle className="h-6 w-6 text-purple-600 dark:text-purple-300" />
              </div>
              <h1 className="text-3xl font-bold">Help & Support</h1>
            </div>
            <p className="text-muted-foreground">
              Get answers to common questions and learn how to use CellSurf
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="px-4 py-8">
          <div className="mx-auto max-w-6xl space-y-8">
            {/* Quick Tips */}
            <section>
              <h2 className="text-2xl font-bold mb-4">Quick Tips</h2>
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Start with Home
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Browse featured targets or use the search bar to find specific genes of interest.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Explore Database
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Use the Database tab to access comprehensive data with powerful search and filtering options.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Use Analytics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      View statistical insights and rankings to identify the most promising drug targets.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </section>

            {/* FAQ */}
            <section>
              <h2 className="text-2xl font-bold mb-4">Frequently Asked Questions</h2>
              <div className="space-y-3">
                {faqs.map((faq, idx) => (
                  <Card key={idx}>
                    <CardHeader>
                      <CardTitle className="text-base flex items-start gap-2">
                        <MessageSquare className="h-4 w-4 mt-0.5 flex-shrink-0 text-primary" />
                        {faq.q}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{faq.a}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>

            {/* Troubleshooting */}
            <section>
              <h2 className="text-2xl font-bold mb-4">Troubleshooting</h2>
              <div className="space-y-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-600" />
                      No search results found
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-2">
                      Try searching with different keywords or check the spelling of the gene/protein name. Use the Database tab to browse all available targets.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-600" />
                      Page loading slowly
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-2">
                      Refresh your browser or clear the cache. If the issue persists, try accessing the site from a different device or browser.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-600" />
                      Cannot access target details
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-2">
                      Make sure the target exists in our database. Return to the home page and search again using the correct gene name.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </section>

            {/* Contact */}
            <section className="bg-slate-50 dark:bg-slate-900 rounded-lg p-6">
              {!showContactForm ? (
                <div className="text-center">
                  <h2 className="text-2xl font-bold mb-2">Still need help?</h2>
                  <p className="text-muted-foreground mb-4">
                    If you have additional questions or feedback, please reach out to our support team.
                  </p>
                  <Button onClick={() => setShowContactForm(true)}>
                    Contact Support
                  </Button>
                </div>
              ) : (
                <div className="max-w-2xl mx-auto">
                  <ContactForm onClose={() => setShowContactForm(false)} />
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
}
