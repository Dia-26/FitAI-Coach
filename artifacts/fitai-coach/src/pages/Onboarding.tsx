import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Activity, ArrowRight, ChevronRight, Check } from "lucide-react";
import { useLocation } from "wouter";
import { useState, useEffect } from "react";
import { useUser } from "@clerk/react";
import { useCreateUserProfile, useGetUserProfile, UserProfileInputFitnessGoal, UserProfileInputFitnessLevel } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

const onboardingSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  age: z.coerce.number().min(13).max(120),
  gender: z.string().min(1, "Please select a gender"),
  heightCm: z.coerce.number().min(50).max(300),
  weightKg: z.coerce.number().min(20).max(400),
  fitnessGoal: z.nativeEnum(UserProfileInputFitnessGoal),
  fitnessLevel: z.nativeEnum(UserProfileInputFitnessLevel),
  existingInjuries: z.string().optional(),
  availableEquipment: z.string().optional(),
  preferredWorkoutDurationMin: z.number().min(15).max(180),
});

type OnboardingData = z.infer<typeof onboardingSchema>;

const STEPS = [
  { id: "personal", title: "Personal Details" },
  { id: "body", title: "Body Metrics" },
  { id: "goals", title: "Goals & Level" },
  { id: "equipment", title: "Preferences" },
];

export function Onboarding() {
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(0);

  const { data: profile, isLoading: isProfileLoading } = useGetUserProfile();
  
  useEffect(() => {
    if (profile?.onboardingCompleted) {
      setLocation("/dashboard");
    }
  }, [profile, setLocation]);

  const createProfile = useCreateUserProfile();

  const form = useForm<OnboardingData>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      fullName: user?.fullName || "",
      age: undefined,
      gender: "",
      heightCm: undefined,
      weightKg: undefined,
      fitnessGoal: "general_fitness" as any,
      fitnessLevel: "beginner" as any,
      existingInjuries: "",
      availableEquipment: "None (Bodyweight only)",
      preferredWorkoutDurationMin: 45,
    },
  });

  const validateCurrentStep = async () => {
    let fieldsToValidate: any[] = [];
    if (currentStep === 0) fieldsToValidate = ["fullName", "age", "gender"];
    if (currentStep === 1) fieldsToValidate = ["heightCm", "weightKg"];
    if (currentStep === 2) fieldsToValidate = ["fitnessGoal", "fitnessLevel"];
    
    if (fieldsToValidate.length > 0) {
      const isValid = await form.trigger(fieldsToValidate as any);
      return isValid;
    }
    return true;
  };

  const nextStep = async () => {
    const isValid = await validateCurrentStep();
    if (isValid && currentStep < STEPS.length - 1) {
      setCurrentStep(s => s + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) setCurrentStep(s => s - 1);
  };

  const onSubmit = (data: OnboardingData) => {
    createProfile.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/users/profile"] });
          toast({ title: "Profile created", description: "Welcome to FitAI Coach!" });
          setLocation("/dashboard");
        },
        onError: (err) => {
          toast({ title: "Error", description: "Failed to create profile. Please try again.", variant: "destructive" });
        }
      }
    );
  };

  if (isProfileLoading) return null;

  return (
    <div className="min-h-[100dvh] flex bg-muted/30">
      <div className="hidden lg:flex w-1/3 bg-primary text-primary-foreground p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1000&auto=format&fit=crop')] bg-cover bg-center mix-blend-overlay opacity-20" />
        <div className="relative z-10 flex items-center gap-2">
          <Activity className="w-8 h-8" />
          <span className="font-bold text-2xl">FitAI</span>
        </div>
        <div className="relative z-10">
          <h2 className="text-4xl font-bold mb-6">Let's build your perfect plan.</h2>
          <div className="space-y-6">
            {STEPS.map((step, idx) => (
              <div key={step.id} className="flex items-center gap-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors duration-300 ${
                  idx < currentStep ? "bg-white text-primary border-white" : 
                  idx === currentStep ? "border-white text-white" : "border-white/30 text-white/50"
                }`}>
                  {idx < currentStep ? <Check className="w-4 h-4" /> : <span className="text-sm font-semibold">{idx + 1}</span>}
                </div>
                <span className={`text-lg font-medium transition-colors ${idx <= currentStep ? "text-white" : "text-white/50"}`}>
                  {step.title}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 text-primary-foreground/70 text-sm">
          Precision coaching starts with accurate data.
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 relative">
        <div className="w-full max-w-xl">
          <div className="lg:hidden mb-8">
            <div className="flex items-center gap-2 mb-6">
              <Activity className="w-6 h-6 text-primary" />
              <span className="font-bold text-xl">FitAI Coach</span>
            </div>
            <Progress value={((currentStep + 1) / STEPS.length) * 100} className="h-2 mb-2" />
            <div className="text-sm font-medium text-muted-foreground">Step {currentStep + 1} of {STEPS.length}</div>
          </div>

          <div className="bg-card border rounded-3xl p-8 sm:p-10 shadow-xl shadow-primary/5">
            <h1 className="text-3xl font-bold mb-2">{STEPS[currentStep].title}</h1>
            <p className="text-muted-foreground mb-8">
              {currentStep === 0 && "Let's get to know you."}
              {currentStep === 1 && "Accuracy here ensures safe workout generation."}
              {currentStep === 2 && "What are we aiming for?"}
              {currentStep === 3 && "Any constraints we should know about?"}
            </p>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                {/* STEP 0: Personal */}
                {currentStep === 0 && (
                  <div className="space-y-4 animate-in slide-in-from-right-4 fade-in">
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl><Input placeholder="John Doe" {...field} data-testid="input-fullname" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="age"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Age</FormLabel>
                            <FormControl><Input type="number" placeholder="25" {...field} data-testid="input-age" /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="gender"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Gender</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-gender"><SelectValue placeholder="Select" /></SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="male">Male</SelectItem>
                                <SelectItem value="female">Female</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                )}

                {/* STEP 1: Body Metrics */}
                {currentStep === 1 && (
                  <div className="space-y-4 animate-in slide-in-from-right-4 fade-in">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="heightCm"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Height (cm)</FormLabel>
                            <FormControl><Input type="number" placeholder="175" {...field} data-testid="input-height" /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="weightKg"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Weight (kg)</FormLabel>
                            <FormControl><Input type="number" placeholder="70" {...field} data-testid="input-weight" /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                )}

                {/* STEP 2: Goals & Level */}
                {currentStep === 2 && (
                  <div className="space-y-4 animate-in slide-in-from-right-4 fade-in">
                    <FormField
                      control={form.control}
                      name="fitnessGoal"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Primary Goal</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-goal"><SelectValue placeholder="Select Goal" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="weight_loss">Weight Loss</SelectItem>
                              <SelectItem value="muscle_gain">Muscle Gain</SelectItem>
                              <SelectItem value="strength_building">Strength Building</SelectItem>
                              <SelectItem value="flexibility">Flexibility</SelectItem>
                              <SelectItem value="general_fitness">General Fitness</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="fitnessLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Level</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-level"><SelectValue placeholder="Select Level" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="beginner">Beginner (New to working out)</SelectItem>
                              <SelectItem value="intermediate">Intermediate (Works out sometimes)</SelectItem>
                              <SelectItem value="advanced">Advanced (Works out regularly)</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* STEP 3: Equipment & Duration */}
                {currentStep === 3 && (
                  <div className="space-y-6 animate-in slide-in-from-right-4 fade-in">
                    <FormField
                      control={form.control}
                      name="preferredWorkoutDurationMin"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex justify-between">
                            <span>Preferred Duration</span>
                            <span className="text-primary font-bold">{field.value} min</span>
                          </FormLabel>
                          <FormControl>
                            <Slider 
                              min={15} max={180} step={5} 
                              value={[field.value]} 
                              onValueChange={(v) => field.onChange(v[0])}
                              className="py-4"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="availableEquipment"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Available Equipment</FormLabel>
                          <FormControl>
                            <Textarea placeholder="e.g. Dumbbells, pull-up bar, resistance bands" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="existingInjuries"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Injuries or Limitations (Optional)</FormLabel>
                          <FormControl>
                            <Textarea placeholder="e.g. Bad lower back, shoulder pain" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                <div className="flex gap-4 pt-6 mt-8 border-t">
                  {currentStep > 0 && (
                    <Button type="button" variant="outline" onClick={prevStep} className="w-full" data-testid="button-prev">
                      Back
                    </Button>
                  )}
                  {currentStep < STEPS.length - 1 ? (
                    <Button type="button" onClick={nextStep} className="w-full" data-testid="button-next">
                      Continue <ChevronRight className="ml-2 w-4 h-4" />
                    </Button>
                  ) : (
                    <Button type="submit" disabled={createProfile.isPending} className="w-full" data-testid="button-submit-onboarding">
                      {createProfile.isPending ? "Creating Plan..." : "Complete Setup"}
                    </Button>
                  )}
                </div>

              </form>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
}
