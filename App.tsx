
import React, { useState, useEffect, useRef } from 'react';
import { Story } from './types';
import { generateStoryAndImage } from './services/geminiService';
import Spinner from './components/Spinner';
import StoryContent from './components/StoryContent';

const StarIcon = ({ className }: { className: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 .587l3.668 7.568 8.332 1.151-6.064 5.828 1.48 8.279L12 18.896l-7.416 4.517 1.48-8.279-6.064-5.828 8.332-1.151z"/>
  </svg>
);

const MicrophoneIcon = ({ className }: { className: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z"/>
  </svg>
);


const App = () => {
  const [topic, setTopic] = useState<string>('');
  const [story, setStory] = useState<Story | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'pt-BR';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setTopic(transcript);
        setIsListening(false);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        if (event.error === 'not-allowed') {
             setError('Permissão do microfone negada. Verifique as configurações do seu navegador.');
        } else if (event.error === 'no-speech') {
             // Ignore no-speech error or generic error to avoid annoyance
        } else {
             setError(`Erro no microfone: ${event.error}`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };
      
      recognitionRef.current = recognition;
    }
  }, []);

  const handleListen = () => {
    if (isLoading) return;

    if (!recognitionRef.current) {
        setError("Seu navegador não suporta reconhecimento de voz ou a permissão foi negada.");
        return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
      setError(null);
      setTopic('');
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setStory(null);
    setImageUrl(null);

    try {
      const result = await generateStoryAndImage(topic);
      setStory(result.story);
      setImageUrl(result.imageUrl);
    } catch (err: any) {
      setError(err.message || 'Ocorreu um erro desconhecido.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!story) return;
    setIsGeneratingPdf(true);

    const element = document.getElementById('story-content');
    
    // Configurações otimizadas para alta qualidade e evitar cortes
    const opt = {
      margin:       [0.4, 0.4, 0.4, 0.4], 
      filename:     `${story.title.replace(/\s+/g, '_')}.pdf`,
      image:        { type: 'jpeg', quality: 1 }, // JPEG qualidade máxima para nitidez e arquivo leve
      html2canvas:  { 
        scale: 2, 
        useCORS: true, 
        scrollY: 0,
      },
      jsPDF:        { unit: 'in', format: 'a4', orientation: 'portrait' },
      pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] } 
    };

    // Verifica se a biblioteca foi carregada corretamente
    if ((window as any).html2pdf) {
      (window as any).html2pdf().set(opt).from(element).save().then(() => {
        setIsGeneratingPdf(false);
      }).catch((err: any) => {
        console.error('Erro ao gerar PDF:', err);
        setError('Erro ao gerar o arquivo PDF.');
        setIsGeneratingPdf(false);
      });
    } else {
      // Fallback para impressão nativa se a lib não estiver carregada
      window.print();
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-200 via-blue-200 to-cyan-300 text-gray-800 p-4 sm:p-6 lg:p-8">
      <style>{`
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          #story-content {
            box-shadow: none !important;
            margin: 0 !important;
            max-width: 100% !important;
          }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.8s ease-out forwards;
        }
      `}</style>
      
      <main className="container mx-auto">
        <header className="text-center my-8 print:hidden">
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black text-blue-900 drop-shadow-lg">
            Fábrica de Histórias Mágicas
          </h1>
          <p className="mt-4 text-xl text-blue-700">
            Dê um tema e a magia da IA criará uma história para você!
          </p>
        </header>

        <div className="bg-white/70 backdrop-blur-md p-6 rounded-3xl shadow-lg max-w-2xl mx-auto print:hidden">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="relative w-full flex-grow">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                placeholder="Ex: um coelho que queria voar"
                className="flex-grow w-full text-lg pl-5 pr-14 py-3 border-2 border-blue-300 rounded-full focus:ring-4 focus:ring-blue-300 focus:outline-none transition-shadow duration-300"
                disabled={isLoading}
              />
              <button
                onClick={handleListen}
                disabled={isLoading}
                className="absolute right-0 top-0 h-full px-4 text-gray-500 hover:text-blue-600 disabled:text-gray-300 disabled:cursor-not-allowed transition-colors duration-300"
                aria-label={isListening ? "Parar de ouvir" : "Falar o tema"}
                title="Falar o tema"
              >
                <MicrophoneIcon className={`w-6 h-6 transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-blue-500'}`} />
              </button>
            </div>
            <button
              onClick={handleGenerate}
              disabled={isLoading || !topic.trim()}
              className="flex-shrink-0 flex items-center justify-center bg-blue-600 text-white font-bold text-lg px-8 py-3 rounded-full hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed transition-all duration-300 shadow-md hover:shadow-lg transform hover:-translate-y-1 w-full sm:w-auto"
            >
              {isLoading ? (
                <>
                  <Spinner />
                  <span className="ml-3">Criando...</span>
                </>
              ) : (
                <>
                  <StarIcon className="w-6 h-6 mr-2" />
                  <span>Gerar História</span>
                </>
              )}
            </button>
          </div>
           {isListening && <p className="text-center text-blue-600 mt-2 animate-pulse">Ouvindo... Fale agora!</p>}
        </div>

        {error && (
          <div className="text-center mt-8 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg max-w-2xl mx-auto animate-fade-in">
            <strong>Oops!</strong> {error}
          </div>
        )}

        {isLoading && !story && (
          <div className="text-center mt-12 animate-fade-in">
             <div className="inline-block relative">
               <StarIcon className="w-24 h-24 text-yellow-400 animate-pulse" />
               <StarIcon className="w-12 h-12 text-yellow-300 absolute top-0 right-0 animate-ping" />
             </div>
            <p className="text-2xl font-bold text-blue-800 mt-4">
              Aguarde um momento...
            </p>
            <p className="text-lg text-blue-600">
              Estamos misturando um pouco de pó de pirlimpimpim na sua história!
            </p>
          </div>
        )}

        {story && imageUrl && (
          <>
            <div className="animate-fade-in">
              <StoryContent story={story} imageUrl={imageUrl} />
            </div>
            <div className="text-center my-8 print:hidden">
              <p className="mb-4 text-blue-700">Gostou? Baixe o PDF para guardar!</p>
              <button
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf}
                className="bg-pink-500 text-white font-bold text-lg px-8 py-3 rounded-full hover:bg-pink-600 disabled:bg-pink-300 disabled:cursor-not-allowed transition-colors duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-1 flex items-center justify-center mx-auto"
              >
                {isGeneratingPdf ? (
                  <>
                    <Spinner />
                    <span className="ml-2">Gerando PDF...</span>
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 inline-block mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Baixar História (PDF)
                  </>
                )}
              </button>
            </div>
          </>
        )}

      </main>
    </div>
  );
};

export default App;
