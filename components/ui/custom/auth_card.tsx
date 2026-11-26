import { ReactNode } from 'react';
import { Link } from 'expo-router';
import { Checkbox } from 'expo-checkbox';
import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthstore } from '@/store/auth';
import CustomButton from '@/components/ui/custom/button';

interface AuthCardProps {
  children: ReactNode;
  page?: 'login' | 'register' | 'forgot' | 'verification';
  /** Verification page: seconds until a new code can be requested (0 = can resend now). */
  resendIn?: number;
  onResend?: () => void;
}

export default function AuthCard({
  children,
  page = 'login',
  resendIn = 0,
  onResend,
}: AuthCardProps) {
  const agreedToTerms = useAuthstore((s) => s.agreedToTerms);
  const setAgreedToTerms = useAuthstore((s) => s.setAgreedToTerms);

  return (
    <View
      className={` flex w-full flex-col ${page === 'forgot' ? 'gap-3' : 'gap-5'} rounded-lg border border-base-border px-5`}>
      <LinearGradient
        colors={['#424141', '#282727', '#0a0a0a']}
        start={{ x: 0.2, y: 3 }}
        end={{ x: 0.2, y: 0 }}
        style={{
          borderRadius: 8,
        }}
        className="absolute left-0 right-0 top-0 h-full"
      />
      <View className="pt-10">{children}</View>
      <View className="flex-col items-center justify-center gap-5">
        {(page === 'register' || page === 'login') && (
          <View className="flex flex-row items-center gap-3">
            <View className="h-0.5 w-8 rounded bg-[#1E1E1E]" />
            <Text className="font-promptMedium text-base text-white/50">Or</Text>
            <View className="h-0.5 w-8 rounded bg-[#1E1E1E]" />
          </View>
        )}

        <View className="flex w-full flex-col gap-3 pb-10">
          {(page === 'register' || page === 'login') && (
            <CustomButton
              continuewith={'google'}
              value={page === 'login' ? 'Sign in with Google' : 'Sign up with Google'}
              variant={'secondary'}
              onPress={() => {
                console.log('local');
              }}
            />
          )}
          {page === 'login' && (
            <View className="flex flex-row items-center justify-between">
              <Link href="/(auth)/register" asChild>
                <Text className="font-promptLight text-sm text-white">Create account</Text>
              </Link>
              <Link href="/(auth)/forgot_password" asChild>
                <Text className="font-promptLight text-sm text-white">Forgot password</Text>
              </Link>
            </View>
          )}
          {page === 'register' && (
            <View className="flex w-full flex-col items-end gap-3 overflow-auto">
              <Link href="/(auth)" asChild>
                <Text className="font-promptLight text-sm text-white">Already have an account</Text>
              </Link>
              <View className="flex w-full flex-row items-center gap-3">
                <Checkbox
                  color={agreedToTerms ? '#000000' : '#ffffff'}
                  value={agreedToTerms}
                  style={{
                    width: 20,
                    height: 20,
                  }}
                  onValueChange={(value) => {
                    setAgreedToTerms(value);
                  }}
                />
                <Text className="flex-1 font-promptRegular text-sm text-[#DEDEDE]/[0.62] ">
                  By Clicking &quot;Create account&quot; you agree to our{' '}
                  <Link href={'/(auth)'} asChild>
                    <Text className="text-white underline">Terms</Text>
                  </Link>{' '}
                  &{' '}
                  <Link href={'/(auth)'} asChild>
                    <Text className="text-white underline">Conditions</Text>
                  </Link>
                  .
                </Text>
              </View>
            </View>
          )}
          {page === 'forgot' && (
            <View className="-py-2 flex w-full flex-col items-end">
              <Link href="/(auth)" asChild>
                <Text className="font-promptLight text-sm text-white">Remember your account?</Text>
              </Link>
            </View>
          )}
          {page === 'verification' && (
            <View className="flex w-full flex-col items-center">
              {resendIn > 0 ? (
                <Text className="font-promptLight text-[15px] text-[#4F4F4F]/[0.46]">
                  Resend in {resendIn} seconds
                </Text>
              ) : (
                <Pressable onPress={onResend} hitSlop={12}>
                  <Text className="font-promptLight text-[15px] text-white underline">
                    Resend code
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
