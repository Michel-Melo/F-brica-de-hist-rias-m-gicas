
import React, { useState, useEffect } from 'react';
import { Story } from '../types';
import * as QRCode from 'qrcode';

// ==============================================================================
// ÁREA DE CONFIGURAÇÃO DE DOAÇÃO
// ==============================================================================
// Coloque sua CHAVE PIX (CPF, Email, Celular ou Aleatória) dentro das aspas abaixo.
// O QR Code será gerado automaticamente com base nessa chave.
const SUA_CHAVE_PIX = "michelpaulo1985@gmail.com"; 
// ==============================================================================

interface StoryContentProps {
  story: Story;
  imageUrl: string;
}

// Função auxiliar para calcular o CRC16 do padrão Pix
const getCRC16 = (payload: string): string => {
  let crc = 0xFFFF;
  const polynomial = 0x1021;

  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ polynomial;
      } else {
        crc = crc << 1;
      }
    }
  }
  return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
};

// Função para gerar o payload "Copia e Cola" do Pix
const generatePixPayload = (key: string, name: string, city: string, txId: string = '***'): string => {
  const formatField = (id: string, value: string) => {
    const len = value.length.toString().padStart(2, '0');
    return `${id}${len}${value}`;
  };

  const payloadKey = formatField('00', 'br.gov.bcb.pix') + formatField('01', key);
  
  // Remove acentos e caracteres especiais básicos para garantir compatibilidade
  const normalize = (str: string) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const safeName = normalize(name).substring(0, 25);
  const safeCity = normalize(city).substring(0, 15);

  let payload = 
    formatField('00', '01') + // Payload Format Indicator
    formatField('26', payloadKey) + // Merchant Account Info
    formatField('52', '0000') + // Merchant Category Code
    formatField('53', '986') + // Transaction Currency (BRL)
    formatField('58', 'BR') + // Country Code
    formatField('59', safeName) + // Merchant Name
    formatField('60', safeCity) + // Merchant City
    formatField('62', formatField('05', txId)); // Additional Data Field (TxID)

  payload += '6304'; // CRC16 ID + Length

  const crc = getCRC16(payload);
  return payload + crc;
};

const StoryContent = ({ story, imageUrl }: StoryContentProps) => {
  const [qrCodeImgSrc, setQrCodeImgSrc] = useState<string>('');

  useEffect(() => {
    const generateQRCode = async () => {
      try {
        // Gera o payload oficial do Pix
        const pixPayload = generatePixPayload(SUA_CHAVE_PIX, "Fabrica de Historias", "Brasil");
        
        // Gera o QR Code como uma string SVG
        // O SVG é vetorial (infinitamente nítido) e leve.
        const svgString = await QRCode.toString(pixPayload, {
            type: 'svg',
            width: 300,
            margin: 2,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        });
        
        // TRUQUE PARA O PDF: Converter o SVG em Base64 Data URI.
        // Isso faz com que o gerador de PDF "pense" que é uma imagem comum (como um PNG/JPG),
        // evitando erros de renderização de tags <svg> ou <canvas> complexas.
        const base64Svg = btoa(unescape(encodeURIComponent(svgString)));
        const dataUrl = `data:image/svg+xml;base64,${base64Svg}`;
        
        setQrCodeImgSrc(dataUrl);
      } catch (error) {
        console.error("Erro ao gerar QR Code:", error);
      }
    };

    if (SUA_CHAVE_PIX) {
      generateQRCode();
    }
  }, []);

  return (
    <div id="story-content" className="bg-white rounded-3xl p-8 sm:p-12 w-full max-w-4xl mx-auto my-8 border border-gray-200">
      <h1 className="text-4xl sm:text-5xl font-black text-center text-blue-800 mb-8 leading-tight">
        {story.title}
      </h1>
      <div className="mb-8 rounded-2xl overflow-hidden border-4 border-blue-100">
        <img
          src={imageUrl}
          alt={story.title}
          className="w-full h-auto object-cover"
        />
      </div>
      <div className="text-black text-lg sm:text-xl leading-relaxed space-y-4 text-justify font-bold">
        {story.story.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      
      {/* Seção Moral */}
      <div className="mt-10 pt-6 border-t-4 border-blue-200 break-inside-avoid">
        <h2 className="text-2xl sm:text-3xl font-black text-blue-700 mb-3 text-center">
          Moral da História
        </h2>
        <p className="text-black italic text-lg sm:text-xl text-center font-bold px-4">
          {story.moral}
        </p>
      </div>

      {/* Seção de Desenho para a Criança */}
      <div className="mt-8 break-inside-avoid">
        <div className="border-4 border-dashed border-blue-300 rounded-3xl p-6 sm:p-8 bg-blue-50">
            <h3 className="text-2xl sm:text-3xl font-black text-center text-blue-600 mb-2 uppercase tracking-wide">
                Espaço do Pequeno Artista
            </h3>
            <p className="text-center text-black font-bold mb-6 text-lg">
                Use o espaço  abaixo para desenhar a sua parte favorita da história!
            </p>
            <div className="w-full h-[350px] bg-white border-2 border-blue-200 rounded-2xl shadow-sm"></div>
        </div>
      </div>

      {/* Seção QR Code de Apoio */}
      <div className="mt-8 pt-6 border-t border-gray-200 break-inside-avoid text-center">
        <div className="bg-blue-50 rounded-3xl p-8 border border-blue-100 inline-block max-w-lg w-full">
            <h3 className="text-xl font-black text-blue-800 mb-2">
              Gostou da história? 💙
            </h3>
            <p className="text-blue-900 mb-6 text-sm sm:text-base font-semibold">
              Ajude a manter a Fábrica de Histórias Mágicas funcionando! Sua contribuição nos ajuda a criar mais magia.
            </p>
            
            <div className="bg-white p-4 rounded-xl shadow-sm inline-block border-2 border-blue-200 mb-2">
              {qrCodeImgSrc ? (
                <img 
                  src={qrCodeImgSrc}
                  alt="QR Code Pix"
                  className="w-32 h-32 sm:w-40 sm:h-40"
                  style={{ display: 'block' }}
                />
              ) : (
                <div className="w-32 h-32 sm:w-40 sm:h-40 flex items-center justify-center bg-gray-100 text-gray-400 text-xs">
                  Carregando QR...
                </div>
              )}
            </div>
            
            <div className="text-center">
                <p className="text-xs text-blue-500 font-bold uppercase tracking-wider mb-1">
                  Escaneie ou use a chave Pix:
                </p>
                <p className="text-sm font-black text-blue-800 bg-blue-100/50 py-1 px-3 rounded-lg inline-block select-all">
                  {SUA_CHAVE_PIX}
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default StoryContent;
