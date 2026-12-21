import com.android.apksig.ApkVerifier;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.util.List;

final class VerifyTestApk {
    public static void main(String[] args) throws Exception {
        var keystore = KeyStore.getInstance("PKCS12");
        try (var input = Files.newInputStream(Path.of(args[1]))) {
            keystore.load(input, "android".toCharArray());
        }
        var certificate = keystore.getCertificate("androiddebugkey");
        var result = new ApkVerifier.Builder(Path.of(args[0]).toFile())
                .setMinCheckedPlatformVersion(26)
                .build()
                .verify();
        if (!result.isVerified() || !(result.isVerifiedUsingV2Scheme() || result.isVerifiedUsingV3Scheme())) {
            throw new IllegalStateException("Universal test APK verification failed: " + result.getAllErrors());
        }
        if (certificate == null || !result.getSignerCertificates().equals(List.of(certificate))) {
            throw new IllegalStateException("Universal test APK signer differs from the existing debug certificate.");
        }
        System.out.println("Verified the universal test APK against the existing debug certificate.");
    }
}
