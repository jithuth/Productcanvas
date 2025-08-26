"use client";

import { useState, useRef, ChangeEvent } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Upload, Sparkles, Download, Wand2, X } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/hooks/use-toast';
import { generateBackground } from '@/ai/flows/generate-background';
import { enhanceCompositeImage } from '@/ai/flows/enhance-composite-image';
import { cn } from '@/lib/utils';

export default function Home() {
  const [productImage, setProductImage] = useState<string | null>(null);
  const [productImageName, setProductImageName] = useState<string>('');
  const [backgroundPrompt, setBackgroundPrompt] = useState<string>('A professional studio background, minimalist, with soft lighting');
  const [generatedBackground, setGeneratedBackground] = useState<string | null>(null);
  const [enhancedImage, setEnhancedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('viewer');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleReset();
      const reader = new FileReader();
      reader.onload = (e) => {
        setProductImage(e.target?.result as string);
        setProductImageName(file.name);
        setActiveTab('original');
      };
      reader.readAsDataURL(file);
    }
  };

  const createCompositeImage = (): Promise<string> => {
    return new Promise((resolve, reject) => {
        if (!productImage || !generatedBackground) {
            return reject("Source images not available for compositing.");
        }

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject("Could not get canvas context.");

        const bgImg = new window.Image();
        bgImg.crossOrigin = 'anonymous';
        const productImg = new window.Image();
        productImg.crossOrigin = 'anonymous';

        const onProductLoad = () => {
            canvas.width = productImg.naturalWidth;
            canvas.height = productImg.naturalHeight;
            
            const onBgLoad = () => {
                const canvasAR = canvas.width / canvas.height;
                const bgAR = bgImg.naturalWidth / bgImg.naturalHeight;
                let sx = 0, sy = 0, sWidth = bgImg.naturalWidth, sHeight = bgImg.naturalHeight;

                if (bgAR > canvasAR) {
                    sHeight = bgImg.naturalHeight;
                    sWidth = sHeight * canvasAR;
                    sx = (bgImg.naturalWidth - sWidth) / 2;
                } else {
                    sWidth = bgImg.naturalWidth;
                    sHeight = sWidth / canvasAR;
                    sy = (bgImg.naturalHeight - sHeight) / 2;
                }

                ctx.drawImage(bgImg, sx, sy, sWidth, sHeight, 0, 0, canvas.width, canvas.height);
                ctx.drawImage(productImg, 0, 0);
                resolve(canvas.toDataURL('image/png'));
            };
            
            bgImg.onload = onBgLoad;
            bgImg.onerror = () => reject("Failed to load background image for compositing.");
            bgImg.src = generatedBackground;
        };

        productImg.onload = onProductLoad;
        productImg.onerror = () => reject("Failed to load product image for compositing.");
        productImg.src = productImage;
    });
  };

  const handleGenerate = async () => {
    if (!productImage || !backgroundPrompt) {
      toast({ variant: 'destructive', title: 'Missing Information', description: 'Please upload a product image and provide a background prompt.' });
      return;
    }
    setIsLoading(true);
    setGeneratedBackground(null);
    setEnhancedImage(null);

    try {
      const result = await generateBackground({ productPhotoDataUri: productImage, backgroundPrompt });
      setGeneratedBackground(result.generatedBackgroundDataUri);
      setActiveTab('generated');
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Generation Failed', description: 'Could not generate background. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleEnhance = async () => {
    if (!generatedBackground) return;
    setIsEnhancing(true);

    try {
        const compositeImageUri = await createCompositeImage();
        const result = await enhanceCompositeImage({ compositeImage: compositeImageUri });
        setEnhancedImage(result.enhancedImage);
        setActiveTab('enhanced');
    } catch (error) {
        console.error(error);
        toast({ variant: 'destructive', title: 'Enhancement Failed', description: 'Could not enhance image. Please try again.' });
    } finally {
        setIsEnhancing(false);
    }
  };

  const handleDownload = () => {
    if (!enhancedImage) return;
    const link = document.createElement('a');
    link.href = enhancedImage;
    link.download = `enhanced-${productImageName || 'product'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleReset = () => {
    setProductImage(null);
    setProductImageName('');
    setGeneratedBackground(null);
    setEnhancedImage(null);
    setActiveTab('viewer');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const isProcessing = isLoading || isEnhancing;

  return (
    <div className="flex flex-col min-h-screen bg-background font-body">
      <header className="p-4 border-b border-border/60">
        <div className="container mx-auto flex items-center gap-4">
          <Wand2 className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Product Canvas</h1>
            <p className="text-sm text-muted-foreground">AI-powered background editor & enhancer</p>
          </div>
        </div>
      </header>
      <main className="flex-1 container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
          
          <div className="lg:col-span-4 xl:col-span-3">
            <Card className="h-full flex flex-col sticky top-8">
              <CardHeader>
                <CardTitle>Controls</CardTitle>
                <CardDescription>Follow the steps to transform your product image.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col gap-6">
                <div className="space-y-2">
                  <Label htmlFor="product-image" className='flex items-center gap-2 text-base font-semibold'>
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-bold">1</span>
                    Upload Product Image
                  </Label>
                  <Input id="product-image" type="file" accept="image/*" onChange={handleImageUpload} ref={fileInputRef} className="hidden" />
                  <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="w-full">
                    <Upload className="mr-2" />
                    {productImageName || 'Choose an image'}
                  </Button>
                  {productImage && (
                    <Button variant="ghost" size="sm" className="w-full text-destructive" onClick={handleReset}>
                      <X className="mr-2 h-4 w-4" /> Clear Image
                    </Button>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bg-prompt" className='flex items-center gap-2 text-base font-semibold'>
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-bold">2</span>
                    Describe Background
                  </Label>
                  <Textarea
                    id="bg-prompt"
                    placeholder="e.g., on a marble countertop with kitchen items"
                    value={backgroundPrompt}
                    onChange={(e) => setBackgroundPrompt(e.target.value)}
                    rows={4}
                    disabled={!productImage}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                  <Button onClick={handleGenerate} disabled={!productImage || !backgroundPrompt || isProcessing} className="w-full">
                    {isLoading ? <Spinner className="mr-2" /> : <Sparkles className="mr-2" />}
                    {isLoading ? 'Generating...' : 'Generate Background'}
                  </Button>
                  <Button onClick={handleEnhance} disabled={!generatedBackground || isProcessing} className="w-full">
                    {isEnhancing ? <Spinner className="mr-2" /> : <Wand2 className="mr-2" />}
                    {isEnhancing ? 'Enhancing...' : 'Enhance Quality'}
                  </Button>
                  <Button onClick={handleDownload} disabled={!enhancedImage || isProcessing} variant="secondary" className="w-full">
                    <Download className="mr-2" />
                    Download Image
                  </Button>
              </CardFooter>
            </Card>
          </div>

          <div className="lg:col-span-8 xl:col-span-9">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="viewer" disabled={productImage}>Viewer</TabsTrigger>
                <TabsTrigger value="original" disabled={!productImage}>Original</TabsTrigger>
                <TabsTrigger value="generated" disabled={!generatedBackground}>Generated</TabsTrigger>
                <TabsTrigger value="enhanced" disabled={!enhancedImage}>Enhanced</TabsTrigger>
              </TabsList>
              
              <Card className="mt-4 relative overflow-hidden">
                <CardContent className="p-0">
                  <div className="aspect-square relative bg-muted/30">
                    {(isProcessing) && (
                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm gap-4">
                        <Spinner className="h-10 w-10 text-primary"/>
                        <p className="text-lg font-medium text-foreground">{isLoading ? 'Generating AI background...' : 'Enhancing your image...'}</p>
                        <p className="text-sm text-muted-foreground">This may take a moment.</p>
                      </div>
                    )}
                    
                    <TabsContent value="viewer" className="m-0">
                       <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
                          <Wand2 className="h-16 w-16 text-muted-foreground/30 mb-4" />
                          <h3 className="text-xl font-semibold text-foreground">Image Viewer</h3>
                          <p className="text-muted-foreground">Upload your product image to get started.</p>
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="original" className="m-0">
                      {productImage && <Image src={productImage} alt="Original product" layout="fill" objectFit="contain" />}
                    </TabsContent>

                    <TabsContent value="generated" className="m-0">
                      {generatedBackground && (
                        <div className="absolute inset-0">
                          <Image src={generatedBackground} alt="AI generated background" layout="fill" objectFit="cover" data-ai-hint="abstract background" />
                          {productImage && <Image src={productImage} alt="Product" layout="fill" objectFit="contain" className="z-0" />}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="enhanced" className="m-0">
                      {enhancedImage && <Image src={enhancedImage} alt="Enhanced composite image" layout="fill" objectFit="contain" data-ai-hint="product photo" />}
                    </TabsContent>

                  </div>
                </CardContent>
              </Card>
            </Tabs>
          </div>
        </div>
      </main>
    </div>
  );
}
