import { ArrowLeft, Check } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { useState } from 'react';
import { DiagramKey } from './DiagramKey';
import { InstructionDiagram } from './InstructionDiagram';
import type { Design, View } from '../types';

interface InstructionsViewProps {
  design: Design;
  onNavigate: (view: View) => void;
}

export function InstructionsView({ design, onNavigate }: InstructionsViewProps) {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [selectedMechanism, setSelectedMechanism] = useState<string>('');

  const toggleStep = (stepIndex: number) => {
    if (completedSteps.includes(stepIndex)) {
      setCompletedSteps(completedSteps.filter(s => s !== stepIndex));
    } else {
      setCompletedSteps([...completedSteps, stepIndex]);
    }
  };

  const popupMechanisms = [
    {
      id: 'basic-tab',
      name: 'Basic Tab Pop-Up',
      difficulty: 'Beginner',
      description: 'Simple tab mechanism - perfect for single elements',
      recommended: ['Hearts', 'Stars', 'Sun', 'Moon'],
    },
    {
      id: 'v-fold',
      name: 'V-Fold Pop-Up',
      difficulty: 'Beginner',
      description: 'Creates a strong standing element in the center',
      recommended: ['Birthday Cake', 'Gift Box', 'Trees'],
    },
    {
      id: 'parallel-fold',
      name: 'Parallel Fold',
      difficulty: 'Intermediate',
      description: 'Multiple layers at different depths for 3D scenes',
      recommended: ['Flowers', 'Clouds', 'Sparkles'],
    },
    {
      id: 'box-fold',
      name: 'Box Pop-Up',
      difficulty: 'Intermediate',
      description: 'Creates a 3D box structure that pops up',
      recommended: ['Gift Box', 'Birthday Cake'],
    },
    {
      id: 'rotating',
      name: 'Rotating Mechanism',
      difficulty: 'Advanced',
      description: 'Elements rotate as the card opens',
      recommended: ['Sun', 'Flowers', 'Stars'],
    },
    {
      id: 'accordion',
      name: 'Accordion Fold',
      difficulty: 'Advanced',
      description: 'Creates an extended zigzag effect',
      recommended: ['Music Notes', 'Hearts Stack'],
    },
  ];

  // Set recommended mechanism on mount
  useState(() => {
    const recommended = popupMechanisms.find(m =>
      m.recommended.includes(design.name)
    );
    setSelectedMechanism(recommended?.id || 'basic-tab');
  });

  type Step = { title: string; description: string; diagram: string };
  type MechMap = Record<string, { assembly: Step[] }>;

  const getInstructions = (designName: string, mechanism: string) => {
    const mechanismInstructions: MechMap = {
      'basic-tab': {
        assembly: [
          {
            title: 'Prepare the Card Base',
            description: 'Fold a piece of cardstock in half to create your card body. This will be the base that holds your pop-up.',
            diagram: 'fold-base',
          },
          {
            title: 'Create Pop-Up Tabs',
            description: 'On a separate paper, cut two parallel slits about 2 inches apart in the center fold. Make them 1-2 inches long.',
            diagram: 'slits',
          },
          {
            title: 'Fold the Tab Outward',
            description: 'Push the tab section between the slits forward to create a platform. This will hold your design and make it pop up.',
            diagram: 'tab',
          },
          {
            title: 'Attach Your Design',
            description: 'Apply glue to the back of your cut-out design and attach it to the pop-up tab. Make sure it\'s centered and secure.',
            diagram: 'glue',
          },
        ],
      },
      'v-fold': {
        assembly: [
          {
            title: 'Prepare the Card Base',
            description: 'Fold a piece of cardstock in half to create your card body.',
            diagram: 'fold-base',
          },
          {
            title: 'Create a V-Shaped Tab',
            description: 'Cut a rectangular piece of paper. Fold it in half lengthwise to create a strong V-shape.',
            diagram: 'v-fold-tab',
          },
          {
            title: 'Attach to Card Fold',
            description: 'Apply glue to both outer edges of the V-fold. Align the center crease of the V with the card\'s center fold and press firmly.',
            diagram: 'v-fold-attach',
          },
          {
            title: 'Mount Your Design',
            description: 'Glue your design to the front of the V-fold tab. It will stand up when the card opens.',
            diagram: 'v-fold-design',
          },
        ],
      },
      'parallel-fold': {
        assembly: [
          {
            title: 'Prepare the Card Base',
            description: 'Fold a piece of cardstock in half.',
            diagram: 'fold-base',
          },
          {
            title: 'Create Multiple Tabs',
            description: 'Cut 3-4 pairs of parallel slits at different distances from the fold. Each pair should be closer to the fold than the last.',
            diagram: 'parallel-slits',
          },
          {
            title: 'Fold Each Tab',
            description: 'Push each tab forward at different angles to create depth layers.',
            diagram: 'parallel-tabs',
          },
          {
            title: 'Attach Layered Elements',
            description: 'Glue different parts of your design to each tab, with larger elements in back and smaller in front.',
            diagram: 'parallel-layers',
          },
        ],
      },
      'box-fold': {
        assembly: [
          {
            title: 'Prepare the Card Base',
            description: 'Fold a piece of cardstock in half.',
            diagram: 'fold-base',
          },
          {
            title: 'Create Box Template',
            description: 'Cut a cross-shaped template with a square center and four rectangular flaps.',
            diagram: 'box-template',
          },
          {
            title: 'Score and Fold',
            description: 'Score all edges and fold the flaps to form a box shape.',
            diagram: 'box-fold',
          },
          {
            title: 'Attach Box to Card',
            description: 'Glue the bottom and back flaps to the card\'s inside fold. The box will pop up when opened.',
            diagram: 'box-attach',
          },
        ],
      },
      'rotating': {
        assembly: [
          {
            title: 'Prepare the Card Base',
            description: 'Fold a piece of cardstock in half.',
            diagram: 'fold-base',
          },
          {
            title: 'Create Rotation Arm',
            description: 'Cut two strips of paper. Attach one end of each strip to opposite sides of the card fold.',
            diagram: 'rotate-arm',
          },
          {
            title: 'Connect the Arms',
            description: 'Join the free ends of both strips with a small paper circle or square.',
            diagram: 'rotate-connect',
          },
          {
            title: 'Attach Your Design',
            description: 'Glue your design to the connecting piece. It will rotate as the card opens.',
            diagram: 'rotate-design',
          },
        ],
      },
      'accordion': {
        assembly: [
          {
            title: 'Prepare the Card Base',
            description: 'Fold a piece of cardstock in half.',
            diagram: 'fold-base',
          },
          {
            title: 'Create Accordion Strip',
            description: 'Take a long strip of paper and fold it back and forth in a zigzag pattern, creating 4-6 segments.',
            diagram: 'accordion-fold',
          },
          {
            title: 'Attach Ends to Card',
            description: 'Glue one end of the accordion to each side of the card\'s inside fold.',
            diagram: 'accordion-attach',
          },
          {
            title: 'Decorate the Accordion',
            description: 'Attach your design elements to different segments of the accordion for an extended pop-up effect.',
            diagram: 'accordion-design',
          },
        ],
      },
    };

    const selectedAssembly = mechanismInstructions[mechanism] || mechanismInstructions['basic-tab'];
    const baseInstructions = {
      drawing: [
        {
          title: 'Gather Materials',
          description: 'You will need: paper, pencil, colored markers/pencils, scissors, and glue stick.',
          diagram: 'materials',
        },
        {
          title: 'Draw Your Design',
          description: `Sketch ${designName.toLowerCase()} on a separate piece of paper. Make the design proportional - about 3-4 inches tall works well for most cards.`,
          diagram: 'draw',
        },
        {
          title: 'Add Details',
          description: 'Color and add details to your drawing. Use bright, vibrant colors for the best pop-up effect.',
          diagram: 'color',
        },
        {
          title: 'Cut Out Your Design',
          description: 'Carefully cut around your drawing, leaving clean edges. Consider cutting multiple elements separately if you want layered effects.',
          diagram: 'cut',
        },
      ],
      assembly: selectedAssembly.assembly,
    };

    return baseInstructions;
  };

  const instructions = getInstructions(design.name, selectedMechanism);
  const recommendedMechanism = popupMechanisms.find(m => m.recommended.includes(design.name));

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-8 py-6">
        <div className="max-w-7xl mx-auto">
          <button
            onClick={() => onNavigate('home')}
            className="text-4xl font-serif tracking-wide text-gray-900 hover:opacity-80 transition-opacity mb-2"
          >
            Crease and Canvas
          </button>
          <p className="text-gray-600">Step-by-step guide for your pop-up card</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <Button variant="ghost" onClick={() => onNavigate('inspiration')} className="mb-6">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Inspiration
        </Button>

        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className={`${design.bgColor} p-4 rounded-lg`}>
              <design.icon className={`w-12 h-12 ${design.color}`} />
            </div>
            <div>
              <h1 className="text-3xl font-semibold text-gray-900">{design.name} Pop-Up Card</h1>
              <p className="text-gray-600">Follow these steps to create your card</p>
            </div>
          </div>
        </div>

        {/* Pop-Up Mechanism Selection */}
        <Card className="p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Choose Your Pop-Up Mechanism</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {popupMechanisms.map((mechanism) => {
              const isRecommended = mechanism.id === recommendedMechanism?.id;
              const isSelected = mechanism.id === selectedMechanism;

              return (
                <button
                  key={mechanism.id}
                  onClick={() => setSelectedMechanism(mechanism.id)}
                  className={`
                    relative p-4 rounded-lg border-2 text-left transition-all
                    ${isSelected
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
                    }
                  `}
                >
                  {isRecommended && (
                    <span className="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                      Recommended
                    </span>
                  )}
                  <h3 className="font-semibold text-gray-900 mb-1">{mechanism.name}</h3>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`
                      text-xs px-2 py-0.5 rounded-full
                      ${mechanism.difficulty === 'Beginner' ? 'bg-green-100 text-green-800' : ''}
                      ${mechanism.difficulty === 'Intermediate' ? 'bg-yellow-100 text-yellow-800' : ''}
                      ${mechanism.difficulty === 'Advanced' ? 'bg-red-100 text-red-800' : ''}
                    `}>
                      {mechanism.difficulty}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{mechanism.description}</p>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Diagram Key */}
        <DiagramKey />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Drawing Instructions */}
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-6">Part 1: Drawing</h2>
            <div className="space-y-4">
              {instructions.drawing.map((step, idx) => (
                <Card key={idx} className="p-6">
                  <div className="flex gap-4">
                    <button
                      onClick={() => toggleStep(idx)}
                      className={`
                        flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors
                        ${completedSteps.includes(idx)
                          ? 'bg-green-500 border-green-500'
                          : 'bg-white border-gray-300 hover:border-gray-400'
                        }
                      `}
                    >
                      {completedSteps.includes(idx) && (
                        <Check className="w-5 h-5 text-white" />
                      )}
                    </button>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-2">
                        Step {idx + 1}: {step.title}
                      </h3>
                      <p className="text-gray-600 text-sm mb-3">{step.description}</p>
                      <InstructionDiagram type={step.diagram} design={design} />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Assembly Instructions */}
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-6">Part 2: Assembly</h2>
            <div className="space-y-4">
              {instructions.assembly.map((step, idx) => {
                const stepIndex = idx + instructions.drawing.length;
                return (
                  <Card key={stepIndex} className="p-6">
                    <div className="flex gap-4">
                      <button
                        onClick={() => toggleStep(stepIndex)}
                        className={`
                          flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors
                          ${completedSteps.includes(stepIndex)
                            ? 'bg-green-500 border-green-500'
                            : 'bg-white border-gray-300 hover:border-gray-400'
                          }
                        `}
                      >
                        {completedSteps.includes(stepIndex) && (
                          <Check className="w-5 h-5 text-white" />
                        )}
                      </button>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-2">
                          Step {idx + 1}: {step.title}
                        </h3>
                        <p className="text-gray-600 text-sm mb-3">{step.description}</p>
                        <InstructionDiagram type={step.diagram} design={design} />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-12 flex justify-center">
          <Button size="lg" onClick={() => onNavigate('layers')}>
            Continue to Layer Editor
          </Button>
        </div>
      </main>
    </div>
  );
}
