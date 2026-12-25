package ir.sabokbar.app;
import java.nio.file.*;
public class Dump {
  public static void main(String[] a) throws Exception {
    for (String s : new String(Files.readAllBytes(Paths.get(a[0])), "UTF-8").replace("\r", "").split("={3,}")) {
      BankSms x = BankSms.parse(s);
      System.out.println(x == null ? "null" : (x.in ? "in" : "out") + " " + x.toman + " " + x.bank);
    }
  }
}
